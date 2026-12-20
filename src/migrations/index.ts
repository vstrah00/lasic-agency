import * as migration_20261220_155919_initial from './20261220_155919_initial';
import * as migration_20261220_161517_exact_location from './20261220_161517_exact_location';
import * as migration_20261220_164244_media_credit from './20261220_164244_media_credit';

export const migrations = [
  {
    up: migration_20261220_155919_initial.up,
    down: migration_20261220_155919_initial.down,
    name: '20261220_155919_initial',
  },
  {
    up: migration_20261220_161517_exact_location.up,
    down: migration_20261220_161517_exact_location.down,
    name: '20261220_161517_exact_location',
  },
  {
    up: migration_20261220_164244_media_credit.up,
    down: migration_20261220_164244_media_credit.down,
    name: '20261220_164244_media_credit'
  },
];
