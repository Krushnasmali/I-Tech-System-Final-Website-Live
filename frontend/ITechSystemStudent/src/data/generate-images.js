import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const coursesDir = path.join(__dirname, '..', 'assets', 'images', 'courses');
const companiesDir = path.join(__dirname, '..', 'assets', 'images', 'companies');
const imagesDir = path.join(__dirname, '..', 'assets', 'images');

// Ensure directories exist
[coursesDir, companiesDir, imagesDir].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const generateSVG = (text, bg, fg) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
  <rect width="400" height="300" fill="${bg}" />
  <text x="50%" y="50%" fill="${fg}" font-size="28" font-family="Arial, sans-serif" font-weight="bold" text-anchor="middle" dominant-baseline="middle">
    ${text}
  </text>
</svg>`;

const courses = {
  'fullstack.svg': ['Full Stack', '#172554', '#60a5fa'],
  'datascience.svg': ['Data Science', '#064e3b', '#34d399'],
  'ai-ml.svg': ['AI & ML', '#4c1d95', '#a78bfa'],
  'cloud.svg': ['Cloud', '#7c2d12', '#fb923c'],
  'sap.svg': ['SAP ERP', '#0f172a', '#38bdf8'],
  'salesforce.svg': ['Salesforce', '#1e3a8a', '#93c5fd'],
  'android.svg': ['Android', '#14532d', '#4ade80'],
  'testing.svg': ['Testing', '#831843', '#f472b6'],
  'uiux.svg': ['UI / UX', '#581c87', '#d8b4fe'],
  'marketing.svg': ['Marketing', '#9a3412', '#fbbf24']
};

const companies = {
  'infosys.svg': ['Infosys', '#ffffff', '#000000'],
  'tcs.svg': ['TCS', '#ffffff', '#000000'],
  'wipro.svg': ['Wipro', '#ffffff', '#000000'],
  'capgemini.svg': ['Capgemini', '#ffffff', '#000000'],
  'cognizant.svg': ['Cognizant', '#ffffff', '#000000'],
  'accenture.svg': ['Accenture', '#ffffff', '#000000'],
  'techmahindra.svg': ['Tech Mahindra', '#ffffff', '#000000']
};

for (const [file, [text, bg, fg]] of Object.entries(courses)) {
  fs.writeFileSync(path.join(coursesDir, file), generateSVG(text, bg, fg));
}

for (const [file, [text, bg, fg]] of Object.entries(companies)) {
  fs.writeFileSync(path.join(companiesDir, file), generateSVG(text, bg, fg));
}

// Institute Logo
const logoSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="80" viewBox="0 0 200 80">
  <rect width="200" height="80" rx="10" fill="#0A66C2" />
  <text x="50%" y="50%" fill="#ffffff" font-size="24" font-family="Arial, sans-serif" font-weight="bold" text-anchor="middle" dominant-baseline="middle">
    I-TECH SYSTEM
  </text>
</svg>`;
fs.writeFileSync(path.join(imagesDir, 'logo.jpeg'), logoSvg);

console.log("Images generated successfully!");
