# RGpix-3D-Viewer - Product Requirements Document

## Original Problem Statement
Build a 3D viewer app like Meshy or Tripo3D named 'RGpix-3D-Viewer' with basic 3D model viewing (upload & view), multiple format support (GLB, GLTF, OBJ, FBX, STL), and advanced viewer controls (lighting, material editing, wireframe, animations).

## Architecture
- **Frontend**: React + React Three Fiber + Drei + Three.js + Tailwind + Shadcn UI
- **Backend**: FastAPI + MongoDB + Emergent Object Storage
- **3D Engine**: Three.js with GLTFLoader, OBJLoader, FBXLoader, STLLoader + DRACOLoader

## User Personas
- 3D artists uploading and inspecting models
- Game developers previewing assets
- Product designers reviewing 3D mockups

## Core Requirements
- Upload 3D models in GLB, GLTF, OBJ, FBX, STL formats (max 100MB)
- View models with orbit controls (rotate, zoom, pan)
- Advanced lighting controls (ambient, directional, point light, environment presets)
- Material editor (color, roughness, metalness, opacity, wireframe)
- Animation playback for animated models
- Model info display (vertices, faces, mesh count, animations)

## What's Been Implemented (April 14, 2026)
- Full-stack 3D model viewer with Control Room dark theme
- Backend: Upload, list, download, delete models via object storage + MongoDB
- Frontend: 3-column layout with sidebars, 3D canvas, property panels
- Multi-format 3D loading with auto-centering/scaling
- Lighting panel with environment presets, ambient/directional/point light controls
- Material panel with wireframe toggle, material overrides
- Animation panel with play/pause, speed control, clip selector
- Drag & drop file upload with format validation
- Grid toggle, auto-rotate toggle

## Backlog
- P1: Model thumbnails/previews in sidebar
- P1: Export/download models in different formats
- P2: Camera position presets (front, top, side views)
- P2: Screenshot/snapshot feature
- P2: Measurement/dimension tools
- P3: Model comparison (side-by-side)
- P3: Annotation/comments on models
