/* world module registry (config.world[].module -> class) */
import { Token } from './token.js';
import { ChaiStall } from './chai-stall.js';
import { City } from './city.js';
import { Phone } from './phone.js';
import { QrDecode } from './qr-decode.js';
import { CellTower, RadioWaves, FibreCable } from './radio-fibre.js';
import { AppBank } from './app-bank.js';
import { NpciSwitch } from './npci-switch.js';
import { Vault } from './vault.js';
import { ReturnStreams } from './return-streams.js';
import { ScaleLand } from './scale-land.js';
import { ScreenPhone, Flicker } from './long-extras.js';

export const WORLD = {
  token: Token, chaiStall: ChaiStall, city: City, phone: Phone, qrDecode: QrDecode,
  cellTower: CellTower, radioWaves: RadioWaves, fibre: FibreCable, appBank: AppBank,
  npciSwitch: NpciSwitch, vault: Vault, returnStreams: ReturnStreams, scaleLand: ScaleLand,
  screenPhone: ScreenPhone, flicker: Flicker,   // long-form (phone-02-long)
};
