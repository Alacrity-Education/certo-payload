import * as migration_20260626_172219 from './20260626_172219';
import * as migration_20260718_100300 from './20260718_100300';
import * as migration_20260718_171120 from './20260718_171120';
import * as migration_20261211_212115 from './20261211_212115';
import * as migration_20261211_215537 from './20261211_215537';
import * as migration_20261211_221451 from './20261211_221451';
import * as migration_20261212_000123_add_credential_issued_by from './20261212_000123_add_credential_issued_by';
import * as migration_20261217_142030_add_volunteer_template from './20261217_142030_add_volunteer_template';
import * as migration_20261225_183751_add_one_time_credentials from './20261225_183751_add_one_time_credentials';

export const migrations = [
  {
    up: migration_20260626_172219.up,
    down: migration_20260626_172219.down,
    name: '20260626_172219',
  },
  {
    up: migration_20260718_100300.up,
    down: migration_20260718_100300.down,
    name: '20260718_100300',
  },
  {
    up: migration_20260718_171120.up,
    down: migration_20260718_171120.down,
    name: '20260718_171120',
  },
  {
    up: migration_20261211_212115.up,
    down: migration_20261211_212115.down,
    name: '20261211_212115',
  },
  {
    up: migration_20261211_215537.up,
    down: migration_20261211_215537.down,
    name: '20261211_215537',
  },
  {
    up: migration_20261211_221451.up,
    down: migration_20261211_221451.down,
    name: '20261211_221451',
  },
  {
    up: migration_20261212_000123_add_credential_issued_by.up,
    down: migration_20261212_000123_add_credential_issued_by.down,
    name: '20261212_000123_add_credential_issued_by',
  },
  {
    up: migration_20261217_142030_add_volunteer_template.up,
    down: migration_20261217_142030_add_volunteer_template.down,
    name: '20261217_142030_add_volunteer_template',
  },
  {
    up: migration_20261225_183751_add_one_time_credentials.up,
    down: migration_20261225_183751_add_one_time_credentials.down,
    name: '20261225_183751_add_one_time_credentials'
  },
];
