# Real scans to game files

These scripts made `models/surf_*.dbt` (ground, walls, leaves) and `models/sky_*.dbt`. Run them from one empty work folder, with Python that has Pillow, numpy and scipy. Nothing here is needed to build or play the game.

1. `dltex.py`, `dlmod.py`, `dlhdr.py`: fetch scans, plants and skies from Poly Haven (into `get/tex`, `get/mod`, `get/hdr`).
2. `prep_tex.py OLD_surf_big.dbt`: evens out each scan and writes `surf/T`. Use the surf_big.dbt from before the scans (git history, Dec 2026): a few surfaces are kept from it.
3. `cells.sh a|b|c|d`: Blender and `spray.py` build 15 leaf pictures from scanned twigs, in `cells/`. Not needed if step 4 gets its second folder.
4. `pack2.py OUT_DIR [DIR_WITH_EARLIER_PACKS]`: writes surf_big.dbt (laptop) and surf_small.dbt (phone). With the second folder the leaf sheets are taken over from there unchanged.
5. `sky_from_hdr.py JSON OUT_DIR OLD_sky_big.dbt`: turns sky photos so that the sun stands where the game's sun stands, with brightness matched to the old pack. Settings used (photo, turn, mood of the old picture, then brightness, colour and sun numbers):
   - morning: `["kloofendal_48d_partly_cloudy_puresky",118,"morning",1.0,1.05,44,0]`
   - golden: `["wasteland_clouds_puresky",244,"golden",1.0,1.05,13,0.7]`
   - rain: `["kloofendal_overcast_puresky",130,"morning",0.8,0.8]`
6. `night.py qwantani_night_puresky.hdr OLD_night.png OUT.png`: the night sky, stored 20 times brighter to avoid bands. `src/world/sky.js` divides by 20 again (`kab`).
7. `sky_pack2.py PNG_DIR OUT_DIR`: smooths the horizon and writes sky_big.dbt and sky_small.dbt. `old_pack_sky.py` is the version before it.
