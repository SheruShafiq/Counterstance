# NASA's Earth maps for the title (CS-202, 2026-10-25)

Downloaded 2026-10-25 on the user's go ("Yes, download NASA's Blue Marble and Black Marble maps (public domain) for the title's Earth").
NASA imagery is public domain; credit NASA Earth Observatory.

- `blue-marble-ng_2004-12_5400x2700.jpg`: Blue Marble Next Generation, December 2004, topography and bathymetry, no clouds (Reto Stöckli,
  NASA Earth Observatory), from https://eoimages.gsfc.nasa.gov/images/imagerecords/73000/73909/world.topo.bathy.200412.3x5400x2700.jpg
- `black-marble_2016_3km.jpg`: Black Marble 2016, Earth at night, 13500x6750 (NASA Earth Observatory, Joshua Stevens, Suomi NPP VIIRS),
  from https://eoimages.gsfc.nasa.gov/images/imagerecords/144000/144898/BlackMarble_2016_3km.jpg

What the game serves (img/, 1024x512 since 2026-10-25, HQ: at the title's distance 2048 bought nothing; made with ImageMagick):
- `img/earth-day.jpg`: the Blue Marble, Lanczos to 1024x512, quality 82 (95 KB)
- `img/earth-night.jpg`: the Black Marble's red channel only (the lights; the moonlit land is blue-violet and would lift the black),
  Box to 1024x512, unsharp 0x0.6+0.8 so the lights stay points, levelled 20%-88%, gamma 0.9, tinted black → rgb(255,206,138),
  quality 85 (26 KB)
- `earth-day_2048.jpg`, `earth-night_2048.jpg` here: the first served versions (2048x1024, 271eaef), kept as sources
