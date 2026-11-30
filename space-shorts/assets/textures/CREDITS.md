# Texture credits

All planet / star surface textures in this folder are from **Solar System Scope**
(<https://www.solarsystemscope.com/textures/>) and are licensed
**Creative Commons Attribution 4.0 International (CC BY 4.0)**
<https://creativecommons.org/licenses/by/4.0/>.

> Attribution required. Any video that renders these textures must carry the
> credit line below in its published description.

**Credit line (copy verbatim into each video description):**

```
Planet & Sun textures © Solar System Scope (solarsystemscope.com/textures), CC BY 4.0
```

## Files

| file | Solar System Scope source | notes |
|------|---------------------------|-------|
| `2k_earth_daymap.jpg`      | `2k_earth_daymap.jpg`      | Earth albedo / day map (2048×1024) |
| `2k_earth_clouds.jpg`      | `2k_earth_clouds.jpg`      | cloud layer, used as luminance alpha on the cloud shell |
| `2k_earth_nightmap.jpg`    | `2k_earth_nightmap.jpg`    | city / night lights, used as `emissiveMap` on Earth |
| `2k_earth_normal_map.tif`  | `2k_earth_normal_map.tif`  | original SSS deliverable (TIFF, not browser-loadable) |
| `2k_earth_normal_map.png`  | — converted from the `.tif` | working copy actually loaded by the rig (`normalMap`) |
| `2k_sun.jpg`               | `2k_sun.jpg`               | Sun surface, used as `emissiveMap` on the star core |
| `2k_moon.jpg`              | `2k_moon.jpg`              | Moon albedo (2048×1024), used as `map` on the Moon body — no clouds/normal/night layers (airless, no lights) |

## Provenance note

`solarsystemscope.com` blocks automated downloads (Cloudflare 403). The JPEG maps
were retrieved from **Wikimedia Commons** (`Category:Solar System Scope`), which
mirrors the identical Solar System Scope files under the same CC BY 4.0 license.
The normal map was retrieved as the original `.tif` from a public GitHub mirror
(`sbhaigh/solar-system`) and converted to PNG locally with ffmpeg — pixel data
unchanged. `2k_moon.jpg` came from the same Wikimedia Commons category as the
Earth/Sun JPEGs. In every case the upstream author is Solar System Scope and the
credit line above is what must ship.
