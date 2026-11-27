import { deleteAssets, undoLastDelete } from '#lib/utils/actions.ts';
import { toTimelineAsset } from '#lib/utils/timeline-util.ts';
import { test } from '#test/unit/fixtures.ts';
import { setPage } from '#test/unit/mocks/app-state.svelte.ts';
import { tick } from 'svelte';
import { expect, vi } from 'vitest';
import Layout from './+layout.svelte';

const photos = '/(user)/photos/[[assetId=id]]';
const trash = '/(user)/trash/[[photos=photos]]/[[assetId=id]]';

test('forgets the deletes made on a page once the user leaves it', async ({ data, api, render }) => {
  const [asset] = data.addTimeline({ years: 1 });
  setPage({ route: { id: photos } });
  await render(Layout, () => Promise.resolve({}));

  await deleteAssets(false, vi.fn(), [toTimelineAsset(asset)], vi.fn());
  expect(api.deleteAssets).toHaveBeenCalledWith({ body: { ids: [asset.id], force: false } });

  setPage({ route: { id: trash } });
  await tick();

  await expect(undoLastDelete()).resolves.toBe(false);
  expect(api.restoreAssets).not.toHaveBeenCalled();
  expect(data.getAsset(asset.id)?.isTrashed).toBe(true);
});

test('keeps the deletes undoable while the page only opens or closes an asset', async ({
  data,
  api,
  router,
  render,
}) => {
  const [asset, next] = data.addTimeline({ years: 1 });
  await router.goto(`/photos/${asset.id}`);
  setPage({ route: { id: photos } });
  await render(Layout, () => Promise.resolve({}));

  await deleteAssets(false, vi.fn(), [toTimelineAsset(asset)], vi.fn());
  expect(api.deleteAssets).toHaveBeenCalledWith({ body: { ids: [asset.id], force: false } });

  setPage({ route: { id: photos }, url: new URL(`http://localhost/photos/${next.id}`) });
  await tick();

  await expect(undoLastDelete()).resolves.toBe(true);
  expect(api.restoreAssets).toHaveBeenCalledWith({ body: { ids: [asset.id] } });
  expect(data.getAsset(asset.id)?.isTrashed).toBe(false);
});
