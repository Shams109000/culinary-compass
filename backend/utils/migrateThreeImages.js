const fs = require('fs');
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { connectDB, disconnectDB } = require('../config/db');
const {
  cloudinary,
  CLOUDINARY_FOLDER,
  configureCloudinary,
  isCloudinaryConfigured,
} = require('../config/cloudinary');
const Recipe = require('../models/Recipe');

const TARGET_FILES = [
  'recipe-1797247665541-eec51559b6cb.jpg',
  'recipe-1797248902328-af703dbde4c9.png',
  'recipe-1797317765830-38c29ed40a72.jpg',
];

const LOCAL_UPLOAD_DIR = path.resolve(__dirname, '..', 'uploads', 'recipes');

const migrateThreeImages = async () => {
  const isDryRun = process.argv.includes('--dry-run');

  if (!isCloudinaryConfigured()) {
    console.error(
      '[Migrate] Error: Missing Cloudinary configuration. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env.'
    );
    process.exit(1);
  }

  configureCloudinary();

  console.log(
    `[Migrate] Starting local recipe image migration${isDryRun ? ' (DRY RUN - no uploads or DB writes will occur)' : ''}...`
  );

  let connected = false;
  try {
    await connectDB();
    connected = true;

    for (const filename of TARGET_FILES) {
      const oldValue = `/uploads/recipes/${filename}`;
      const localFilePath = path.join(LOCAL_UPLOAD_DIR, filename);

      const matchingRecipes = await Recipe.find({ image: oldValue }, 'title image').lean();
      console.log(`\n[Migrate] File: ${filename} -> ${matchingRecipes.length} recipe(s) match "${oldValue}"`);

      if (matchingRecipes.length === 0) {
        console.log(`[Migrate] Skipping ${filename}: no recipes reference ${oldValue}.`);
        continue;
      }

      for (const r of matchingRecipes) {
        console.log(`  - Recipe: "${r.title}" (${r._id})`);
      }

      if (!fs.existsSync(localFilePath)) {
        console.log(`[Migrate] Skipping ${filename}: file not found on disk at ${localFilePath}.`);
        continue;
      }

      if (isDryRun) {
        console.log(
          `[Migrate] [DRY RUN] Would upload ${localFilePath} to Cloudinary folder "${CLOUDINARY_FOLDER}" and update ${matchingRecipes.length} recipe(s).`
        );
        continue;
      }

      const uploadResult = await cloudinary.uploader.upload(localFilePath, {
        folder: CLOUDINARY_FOLDER,
        resource_type: 'image',
        transformation: [
          {
            width: 1600,
            height: 1600,
            crop: 'limit',
            quality: 'auto',
          },
        ],
      });

      const updateResult = await Recipe.updateMany(
        { image: oldValue },
        { $set: { image: uploadResult.secure_url } }
      );

      console.log(
        `[Migrate] Uploaded -> ${uploadResult.secure_url} | Modified recipes: ${updateResult.modifiedCount}`
      );
    }

    console.log('\n[Migrate] Completed.');
  } catch (err) {
    console.error('[Migrate] Migration failed:', err.message);
    process.exitCode = 1;
  } finally {
    if (connected) {
      await disconnectDB();
    }
  }
};

migrateThreeImages();
