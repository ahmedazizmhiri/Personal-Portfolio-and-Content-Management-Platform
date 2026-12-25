# Workshop of the 3D worlds

Every world of the site is written in Python, built with Blender, and packed into
a small file for the browser. This folder is only needed to change a world or to
add one. The site itself reads the finished files in `public/flight/v1`.

## Build a world

```bash
pip install bpy numpy pillow      # Blender as a Python module
npm install --no-save meshoptimizer
bash design/flight/build.sh london
```

The second argument is the quality of the light. `bash build.sh london 8` gives a
quick draft in seconds, and the default of 128 takes a few minutes.

| File | What it holds |
| --- | --- |
| `worlds/*.py` | One file per world, plus the plane, the robot, the letters and the turning parts |
| `kit.py` | Basic shapes and materials, and the function that bends a flat plan around a planet |
| `nature.py`, `city.py`, `island.py` | Palms, trees, boats, houses, cars, ground and coast |
| `bake.py` | Measures the soft light on every corner. The sun and its shadows are drawn in the browser |
| `encode.py`, `pack.mjs` | Write the small file that the site loads |
| `clouds.py` | The eight cloud pictures, lit from six sides |
| `continents.mjs` | The outlines of the continents, from the public `world-atlas` data |

Worlds that are letters, robot parts or turning parts have a name and a part:
`title:ahmed`, `robot:head`, `parts:wheel`.

## Add a world for a new project

1. Copy a small world such as `worlds/library.py`, and draw the new one.
2. Build it: `bash design/flight/build.sh myworld`.
3. Add its name to `IslandId`, `islands` and `pageScenes` in
   `components/flight/route.ts`, and describe it in `lib/scenes.ts`, where the
   project gets its world as well.
4. Draw its images: `npm run flight:images myworld`.

Projects without a world of their own show the open sky, so nothing breaks before
that.

## Change a file that is already online

Browsers keep the files in `/flight/v1` for a year. After changing one that is
already online, rename the folder to `v2` and update the paths that name it.
