# JewelCraft — Jewelry Design Studio

JewelCraft is a digital jewelry design studio for creating, customizing, and organizing jewelry concepts. It provides an interactive creative environment for designing rings, necklaces, earrings, and bracelets.

## Features

- Interactive jewelry design workspace
- Ring design studio
- Necklace design studio
- Earring design studio
- Bracelet design studio
- Gemstone library
- Material and metal selection
- Setting and component library
- Color and finish customization
- Jewelry composition tools
- Design collections and gallery
- Design specifications
- Live preview
- 2D SVG / Canvas visualization
- Optional browser-based 3D preview
- Export design concepts and specification sheets

## Technology Stack

- Python
- Flask
- Flask Blueprints
- HTML5
- CSS3
- JavaScript
- Bootstrap 5
- SVG / Canvas
- JSON file-based storage

## Project Structure

```text
JewelCraft/
├── app.py
├── config.py
├── requirements.txt
├── data/
├── blueprints/
│   ├── auth/
│   ├── dashboard/
│   ├── designs/
│   ├── gemstones/
│   ├── materials/
│   ├── collections/
│   └── gallery/
├── templates/
├── static/
│   ├── css/
│   ├── js/
│   └── assets/
└── README.md
```

## Installation

```bash
git clone YOUR_REPOSITORY_URL
cd JewelCraft
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Open `http://127.0.0.1:5000/`.

## Storage

Uses local JSON files for jewelry designs, collections, material information, and user preferences. No database or external API key is required.

Design previews are conceptual and are not guaranteed to represent manufacturing-ready measurements or specifications.

## Design Direction

A premium jewelry-inspired interface using espresso, champagne ivory, muted gold, and dusty rose.

## Project Goal

To create a digital creative studio where users can explore jewelry concepts and organize personalized design collections.
