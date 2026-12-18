const fs = require('fs');
const https = require('https');
const path = require('path');

const dir = 'c:\\Users\\msi\\Desktop\\Haiti Syston\\frontend\\public\\images\\categories';

if (!fs.existsSync(dir)){
    fs.mkdirSync(dir, { recursive: true });
}

const images = [
    { name: 'furniture_bg.jpg', url: 'https://images.unsplash.com/photo-1538688525198-9b88f6f53126?auto=format&fit=crop&w=800&q=80' },
    { name: 'furniture_icon.png', url: 'https://cdn-icons-png.flaticon.com/512/2613/2613093.png' },
    
    { name: 'it_equipment_bg.jpg', url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80' },
    { name: 'it_equipment_icon.png', url: 'https://cdn-icons-png.flaticon.com/512/2888/2888704.png' },
    
    { name: 'vehicles_bg.jpg', url: 'https://images.unsplash.com/photo-1519003722824-194d4455a60c?auto=format&fit=crop&w=800&q=80' },
    { name: 'vehicles_icon.png', url: 'https://cdn-icons-png.flaticon.com/512/2955/2955307.png' },
    
    { name: 'office_supplies_bg.jpg', url: 'https://images.unsplash.com/photo-1505075955904-15583e1df31c?auto=format&fit=crop&w=800&q=80' },
    { name: 'office_supplies_icon.png', url: 'https://cdn-icons-png.flaticon.com/512/3213/3213280.png' },
    
    { name: 'cleaning_bg.jpg', url: 'https://images.unsplash.com/photo-1585421514738-01798e348b17?auto=format&fit=crop&w=800&q=80' },
    { name: 'cleaning_icon.png', url: 'https://cdn-icons-png.flaticon.com/512/2932/2932994.png' },
    
    { name: 'medical_bg.jpg', url: 'https://images.unsplash.com/photo-1584308666744-24d5e4a77d13?auto=format&fit=crop&w=800&q=80' },
    { name: 'medical_icon.png', url: 'https://cdn-icons-png.flaticon.com/512/2966/2966453.png' },
    
    { name: 'tools_bg.jpg', url: 'https://images.unsplash.com/photo-1581147036324-c10811b7d79b?auto=format&fit=crop&w=800&q=80' },
    { name: 'tools_icon.png', url: 'https://cdn-icons-png.flaticon.com/512/2760/2760124.png' },
    
    { name: 'permanent_bg.jpg', url: 'https://images.unsplash.com/photo-1587293852726-70cdb56c2866?auto=format&fit=crop&w=800&q=80' },
    { name: 'permanent_icon.png', url: 'https://cdn-icons-png.flaticon.com/512/2558/2558113.png' },
    
    { name: 'consumables_bg.jpg', url: 'https://images.unsplash.com/photo-1585421514738-01798e348b17?auto=format&fit=crop&w=800&q=80' },
    { name: 'consumables_icon.png', url: 'https://cdn-icons-png.flaticon.com/512/2932/2932994.png' },
    
    { name: 'default_bg.jpg', url: 'https://images.unsplash.com/photo-1587293852726-70cdb56c2866?auto=format&fit=crop&w=800&q=80' },
    { name: 'default_icon.png', url: 'https://cdn-icons-png.flaticon.com/512/2558/2558113.png' }
];

const download = (url, dest) => {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(dest);
        https.get(url, (response) => {
            if (response.statusCode === 302 || response.statusCode === 301) {
                // Handle redirect
                https.get(response.headers.location, (redirectResponse) => {
                    redirectResponse.pipe(file);
                    file.on('finish', () => {
                        file.close(resolve);
                    });
                }).on('error', (err) => {
                    fs.unlink(dest, () => {});
                    reject(err);
                });
            } else {
                response.pipe(file);
                file.on('finish', () => {
                    file.close(resolve);
                });
            }
        }).on('error', (err) => {
            fs.unlink(dest, () => {});
            reject(err);
        });
    });
};

async function run() {
    console.log('Downloading logistics images...');
    for (const img of images) {
        const dest = path.join(dir, img.name);
        try {
            await download(img.url, dest);
            console.log(`Downloaded ${img.name}`);
        } catch (e) {
            console.error(`Failed to download ${img.name}: ${e.message}`);
        }
    }
    console.log('Done!');
}

run();
