Arthur's 3D Food & Drink Store
3D Apps Coursework Project

Overview
This project is an interactive 3D food and drink store website. It presents four 3D models: Salmon Sushi, Sprite, Egg Tart and Hong Kong Style Pineapple Bun. The models were created in Blender and displayed in the browser using Three.js.

How to Run the Website
1. Open the project folder in Visual Studio Code.
2. Install the Live Server extension if it is not already installed.
3. Right click index.html.
4. Select "Open with Live Server".
5. The website should open in the browser.
6. Use the navigation bar to open the About and References pages.

Main Pages
- index.html: Main 3D application page.
- about-me.html: Explains the project theme, modelling process, interaction features, deeper understanding and testing.
- references-page.html: Lists software, libraries, documentation and external texture/branding sources.

Main Folders
- css/: Contains the website styling file.
- js/: Contains the JavaScript and Three.js interaction code.
- data/: Contains products.json, which stores model names, descriptions, file paths and animation types.
- models/: Contains the exported .glb model files used by the website.
- blender-files/: Contains the Blender source files, including original and web-export/baked versions.

3D Models
The website includes four models:
- Salmon Sushi
- Sprite
- Egg Tart
- Hong Kong Style Pineapple Bun

The Salmon Sushi, Egg Tart and Hong Kong Style Pineapple Bun models used texture baking to preserve visual details when exported for the web. The Sprite model uses a Sprite can label texture, which is credited in the References page.

Main Features
- Product selection buttons to switch between four 3D models.
- Start and stop rotation controls.
- Wireframe mode for inspecting geometry.
- Reset View button to reset camera, rotation, animation state and wireframe mode.
- Normal Light, Dim Light and Warm Store Light modes.
- Front View, Top View and Close-up View camera controls.
- Play Product Animation button for simple model-specific animations.
- Play Complex Animation button for more advanced model-specific animations.
- Responsive layout tested on Windows, Mac and iPhone.

Testing Summary
The website was tested using Live Server in Visual Studio Code. It was tested on Windows, Mac and iPhone. Testing checked model loading, navigation links, product selection, lighting controls, camera controls, wireframe mode, reset view, simple animations, complex animations and responsive layout.

Notes for Marker
Please run the website through Live Server rather than opening index.html directly from the file system. This is because the website loads local .glb model files and JSON data, which work more reliably through a local server.

GitHub codebase archive link:
https://github.com/arthurlaw0722/arthurs-3d-food-drinks-store
The GitHub link is provided as a codebase archive only. The 3D App has not been submitted as an externally hosted website.

Author
Arthur