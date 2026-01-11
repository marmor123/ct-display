# Quickstart: Medical 3D Viewer

## Prerequisites
- Node.js 18+
- NPM 9+

## Installation

1. Clone the repository:
   ```bash
   git clone <repo-url>
   cd ct-display
   ```

2. Install dependencies:
   ```bash
   npm install
   ```
   *Note: This will install `@kitware/vtk.js`, `itk-wasm`, and React/UI deps.*

## Development

1. Start the Vite development server:
   ```bash
   npm run dev
   ```

2. Open browser to `http://localhost:5173`.

## Sample Data

To test the application, you need standard medical imaging files:
- **CT Scan**: A folder of `.dcm` files or a single `.nii.gz` file.
- **Segmentation**: A `.nii.gz` file output from TotalSegmentator (matching the CT geometry).

*Note: Free sample data is available from [OpenNeuro.org](https://openneuro.org/) (e.g., dataset ds000001).*

## Building for Production

```bash
npm run build
# The dist/ folder will contain the static assets including the itk-wasm pipeline workers.
```
