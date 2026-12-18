<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\LogisticItem;

class LogisticItemSeeder extends Seeder
{
    public function run()
    {
        // Clear old ones
        LogisticItem::query()->delete();

        $items = [
            // Permanent - Furniture
            ['name' => 'Executive Office Chair', 'category' => 'Permanent', 'sub_category' => 'Furniture', 'stock' => 15, 'unit' => 'Nos'],
            ['name' => 'Conference Table Large', 'category' => 'Permanent', 'sub_category' => 'Furniture', 'stock' => 4, 'unit' => 'Nos'],
            ['name' => 'Ergonomic Standing Desk', 'category' => 'Permanent', 'sub_category' => 'Furniture', 'stock' => 10, 'unit' => 'Nos'],
            ['name' => 'Steel Filing Cabinet', 'category' => 'Permanent', 'sub_category' => 'Furniture', 'stock' => 20, 'unit' => 'Nos'],
            
            // Permanent - IT Equipment
            ['name' => 'Dell Latitude 5520 Laptop', 'category' => 'Permanent', 'sub_category' => 'IT Equipment', 'stock' => 25, 'unit' => 'Nos'],
            ['name' => 'HP LaserJet Pro M404n', 'category' => 'Permanent', 'sub_category' => 'IT Equipment', 'stock' => 5, 'unit' => 'Nos'],
            ['name' => 'Cisco Catalyst 2960-X Switch', 'category' => 'Permanent', 'sub_category' => 'IT Equipment', 'stock' => 8, 'unit' => 'Nos'],
            ['name' => 'APC Smart-UPS 1500VA', 'category' => 'Permanent', 'sub_category' => 'IT Equipment', 'stock' => 12, 'unit' => 'Nos'],
            
            // Permanent - Machinery
            ['name' => 'Honda EU2200i Generator', 'category' => 'Permanent', 'sub_category' => 'Machinery', 'stock' => 3, 'unit' => 'Nos'],
            ['name' => 'Industrial Floor Scrubber', 'category' => 'Permanent', 'sub_category' => 'Machinery', 'stock' => 2, 'unit' => 'Nos'],
            
            // Permanent - Vehicles
            ['name' => 'Toyota Hilux 4x4', 'category' => 'Permanent', 'sub_category' => 'Vehicles', 'stock' => 6, 'unit' => 'Nos'],
            ['name' => 'Mitsubishi Rosa Bus', 'category' => 'Permanent', 'sub_category' => 'Vehicles', 'stock' => 2, 'unit' => 'Nos'],
            ['name' => 'Yamaha XT660 Motorcycle', 'category' => 'Permanent', 'sub_category' => 'Vehicles', 'stock' => 10, 'unit' => 'Nos'],
            
            // Consumables - Office Supplies
            ['name' => 'A4 Printer Paper', 'category' => 'Consumables', 'sub_category' => 'Office Supplies', 'stock' => 500, 'unit' => 'Packs'],
            ['name' => 'Blue Ballpoint Pens', 'category' => 'Consumables', 'sub_category' => 'Office Supplies', 'stock' => 200, 'unit' => 'Boxes'],
            ['name' => 'Sticky Notes 3x3', 'category' => 'Consumables', 'sub_category' => 'Office Supplies', 'stock' => 150, 'unit' => 'Packs'],
            ['name' => 'Stapler Pins Standard', 'category' => 'Consumables', 'sub_category' => 'Office Supplies', 'stock' => 80, 'unit' => 'Boxes'],
            
            // Consumables - Cleaning Supplies
            ['name' => 'Bleach Disinfectant', 'category' => 'Consumables', 'sub_category' => 'Cleaning Supplies', 'stock' => 120, 'unit' => 'L'],
            ['name' => 'Glass Cleaner Spray', 'category' => 'Consumables', 'sub_category' => 'Cleaning Supplies', 'stock' => 60, 'unit' => 'L'],
            ['name' => 'Heavy Duty Trash Bags', 'category' => 'Consumables', 'sub_category' => 'Cleaning Supplies', 'stock' => 300, 'unit' => 'Packs'],
            ['name' => 'Microfiber Cleaning Cloths', 'category' => 'Consumables', 'sub_category' => 'Cleaning Supplies', 'stock' => 250, 'unit' => 'Nos'],
            
            // Consumables - Medical Supplies
            ['name' => 'First Aid Kits Level 2', 'category' => 'Consumables', 'sub_category' => 'Medical Supplies', 'stock' => 45, 'unit' => 'Nos'],
            ['name' => 'N95 Respirator Masks', 'category' => 'Consumables', 'sub_category' => 'Medical Supplies', 'stock' => 1000, 'unit' => 'Nos'],
            ['name' => 'Nitrile Examination Gloves', 'category' => 'Consumables', 'sub_category' => 'Medical Supplies', 'stock' => 500, 'unit' => 'Boxes'],
            ['name' => 'Sterile Gauze Pads', 'category' => 'Consumables', 'sub_category' => 'Medical Supplies', 'stock' => 300, 'unit' => 'Packs'],
            
            // Consumables - Fuel & Lubricants
            ['name' => 'Diesel Fuel D2', 'category' => 'Consumables', 'sub_category' => 'Fuel & Lubricants', 'stock' => 5000, 'unit' => 'L'],
            ['name' => 'Unleaded Gasoline 95', 'category' => 'Consumables', 'sub_category' => 'Fuel & Lubricants', 'stock' => 2000, 'unit' => 'L'],
            ['name' => '10W-40 Synthetic Motor Oil', 'category' => 'Consumables', 'sub_category' => 'Fuel & Lubricants', 'stock' => 100, 'unit' => 'L'],
            
            // Temporary - Hand Tools
            ['name' => 'Crescent Wrench Set', 'category' => 'Temporary', 'sub_category' => 'Hand Tools', 'stock' => 30, 'unit' => 'Sets'],
            ['name' => 'Claw Hammer 16oz', 'category' => 'Temporary', 'sub_category' => 'Hand Tools', 'stock' => 40, 'unit' => 'Nos'],
            ['name' => 'Screwdriver Assortment', 'category' => 'Temporary', 'sub_category' => 'Hand Tools', 'stock' => 50, 'unit' => 'Sets'],
            
            // Temporary - Power Tools
            ['name' => 'DeWalt 20V Cordless Drill', 'category' => 'Temporary', 'sub_category' => 'Power Tools', 'stock' => 15, 'unit' => 'Nos'],
            ['name' => 'Makita Angle Grinder', 'category' => 'Temporary', 'sub_category' => 'Power Tools', 'stock' => 8, 'unit' => 'Nos'],
            ['name' => 'Bosch Circular Saw', 'category' => 'Temporary', 'sub_category' => 'Power Tools', 'stock' => 5, 'unit' => 'Nos'],
            
            // Temporary - Event Gear
            ['name' => 'Folding Chairs Black', 'category' => 'Temporary', 'sub_category' => 'Event Gear', 'stock' => 200, 'unit' => 'Nos'],
            ['name' => 'Portable PA System', 'category' => 'Temporary', 'sub_category' => 'Event Gear', 'stock' => 2, 'unit' => 'Nos'],
            ['name' => 'Pop-up Canopy 10x10', 'category' => 'Temporary', 'sub_category' => 'Event Gear', 'stock' => 10, 'unit' => 'Nos'],
        ];

        foreach ($items as $data) {
            $item = LogisticItem::create([
                'name' => $data['name'],
                'category' => $data['category'],
                'sub_category' => $data['sub_category'],
                'stock_level' => $data['stock'],
                'unit' => $data['unit'],
                'condition' => 'Working',
                'is_serialized' => false,
            ]);

            \App\Models\LogisticItemBatch::create([
                'logistic_item_id' => $item->id,
                'initial_quantity' => $data['stock'],
                'remaining_quantity' => $data['stock']
            ]);
        }
    }
}
