Files created at: smart-mat-prototype

To run locally:
1. Open the folder in VSCode (or any editor).
2. Start a simple static server (e.g. Python 3: `python -m http.server 8000`) from the folder smart-mat-prototype.
3. Open your browser at http://localhost:8000 and click index.html.
4. If the grid doesn't align with your floorplan image, edit style.css and adjust these variables at the top:
   --grid-left, --grid-top, --grid-width, --grid-height to move/resize the clickable grid region.
5. Click any tile in the grid: the avatar will walk along a Manhattan path and the route tiles will light blue.
