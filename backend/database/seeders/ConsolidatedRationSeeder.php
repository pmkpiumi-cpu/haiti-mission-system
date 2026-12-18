<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\RationItem;
use App\Models\RationBatch;
use Illuminate\Support\Facades\DB;

class ConsolidatedRationSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        DB::statement('SET FOREIGN_KEY_CHECKS=0;');
        RationBatch::truncate();
        RationItem::truncate();
        DB::statement('SET FOREIGN_KEY_CHECKS=1;');

        $items = [
            ['item_code' => 'SLRS-001', 'name' => 'Apples (Fruits)', 'category' => 'Fresh Rations', 'sub_category' => 'Fruits', 'unit' => 'Nos', 'stock_level' => 5250, 'description' => 'Each Weight: 0.2 kg | Total Weight: 1050 kg'],
            ['item_code' => 'SLRS-002', 'name' => 'Beef (01kg Packet)', 'category' => 'Fresh Rations', 'sub_category' => 'Meat', 'unit' => 'Packets', 'stock_level' => 200, 'description' => 'Each Weight: 1 kg | Total Weight: 200 kg'],
            ['item_code' => 'SLRS-003', 'name' => 'Butter', 'category' => 'Fresh Rations', 'sub_category' => 'Dairy & Eggs', 'unit' => 'Kg', 'stock_level' => 70, 'description' => 'Each Weight: 1 kg | Total Weight: 70 kg'],
            ['item_code' => 'SLRS-004', 'name' => 'Canned Chicken (400g Tin)', 'category' => 'Dry Rations', 'sub_category' => 'Canned Goods', 'unit' => 'Tins', 'stock_level' => 900, 'description' => 'Each Weight: 0.8 kg | Total Weight: 360 kg'],
            ['item_code' => 'SLRS-005', 'name' => 'Canned Fish (450g Tin)', 'category' => 'Dry Rations', 'sub_category' => 'Canned Goods', 'unit' => 'Tins', 'stock_level' => 884, 'description' => 'Each Weight: 12.85 kg | Total Weight: 792.4 kg'],
            ['item_code' => 'SLRS-006', 'name' => 'Cardamom', 'category' => 'Spices', 'sub_category' => 'Whole Spices', 'unit' => 'Kg', 'stock_level' => 2, 'description' => 'Each Weight: 1 kg | Total Weight: 2 kg'],
            ['item_code' => 'SLRS-007', 'name' => 'Cereal Supplement (Samaposha or Equal)', 'category' => 'Dry Rations', 'sub_category' => 'Grains & Pulses', 'unit' => 'Packets', 'stock_level' => 16, 'description' => 'Each Weight: 5 kg | Total Weight: 80 kg'],
            ['item_code' => 'SLRS-008', 'name' => 'Cheese (50g Portions/Tins)', 'category' => 'Fresh Rations', 'sub_category' => 'Dairy & Eggs', 'unit' => 'Tins', 'stock_level' => 2000, 'description' => 'Each Weight: 0.1 kg | Total Weight: 200 kg'],
            ['item_code' => 'SLRS-009', 'name' => 'Chickpeas', 'category' => 'Dry Rations', 'sub_category' => 'Grains & Pulses', 'unit' => 'Packets', 'stock_level' => 800, 'description' => 'Each Weight: 0.5 kg | Total Weight: 400 kg'],
            ['item_code' => 'SLRS-010', 'name' => 'Chili Pieces', 'category' => 'Spices', 'sub_category' => 'Powdered Spices', 'unit' => 'Kg', 'stock_level' => 50, 'description' => 'Each Weight: 1 kg | Total Weight: 50 kg'],
            ['item_code' => 'SLRS-011', 'name' => 'Chili Powder', 'category' => 'Spices', 'sub_category' => 'Powdered Spices', 'unit' => 'Kg', 'stock_level' => 60, 'description' => 'Each Weight: 1 kg | Total Weight: 60 kg'],
            ['item_code' => 'SLRS-012', 'name' => 'Chocolate (45g)', 'category' => 'Dry Rations', 'sub_category' => 'Sugar & Sweeteners', 'unit' => 'Nos', 'stock_level' => 4000, 'description' => 'Each Weight: 0.045 kg | Total Weight: 180 kg'],
            ['item_code' => 'SLRS-013', 'name' => 'Chocolate Cream Biscuits (450g Packets)', 'category' => 'Dry Rations', 'sub_category' => 'Flours & Baking', 'unit' => 'Packets', 'stock_level' => 928, 'description' => 'Each Weight: 2.05 kg | Total Weight: 445.2 kg'],
            ['item_code' => 'SLRS-014', 'name' => 'Cinnamon Sticks', 'category' => 'Spices', 'sub_category' => 'Whole Spices', 'unit' => 'Kg', 'stock_level' => 5, 'description' => 'Each Weight: 1 kg | Total Weight: 5 kg'],
            ['item_code' => 'SLRS-015', 'name' => 'Cloves', 'category' => 'Spices', 'sub_category' => 'Whole Spices', 'unit' => 'Kg', 'stock_level' => 1, 'description' => 'Each Weight: 1 kg | Total Weight: 1 kg'],
            ['item_code' => 'SLRS-016', 'name' => 'Coconut Milk Powder', 'category' => 'Dry Rations', 'sub_category' => 'Beverages', 'unit' => 'Packets', 'stock_level' => 950, 'description' => 'Each Weight: 1.5 kg | Total Weight: 734 kg'],
            ['item_code' => 'SLRS-017', 'name' => 'Coconut Oil (Liters)', 'category' => 'Dry Rations', 'sub_category' => 'Other', 'unit' => 'L', 'stock_level' => 300, 'description' => 'Each Weight: 1 kg | Total Weight: 300 kg'],
            ['item_code' => 'SLRS-018', 'name' => 'Coffee', 'category' => 'Dry Rations', 'sub_category' => 'Beverages', 'unit' => 'Kg', 'stock_level' => 15, 'description' => 'Each Weight: 1 kg | Total Weight: 15 kg'],
            ['item_code' => 'SLRS-019', 'name' => 'Coriander', 'category' => 'Spices', 'sub_category' => 'Powdered Spices', 'unit' => 'Kg', 'stock_level' => 40, 'description' => 'Each Weight: 1 kg | Total Weight: 40 kg'],
            ['item_code' => 'SLRS-020', 'name' => 'Cowpea', 'category' => 'Dry Rations', 'sub_category' => 'Grains & Pulses', 'unit' => 'Packets', 'stock_level' => 600, 'description' => 'Each Weight: 0.5 kg | Total Weight: 300 kg'],
            ['item_code' => 'SLRS-021', 'name' => 'Cream Cracker Biscuits (450g Packets)', 'category' => 'Dry Rations', 'sub_category' => 'Flours & Baking', 'unit' => 'Packets', 'stock_level' => 1000, 'description' => 'Each Weight: 0.45 kg | Total Weight: 450 kg'],
            ['item_code' => 'SLRS-022', 'name' => 'Crystal Salt', 'category' => 'Spices', 'sub_category' => 'Condiments & Pastes', 'unit' => 'Kg', 'stock_level' => 100, 'description' => 'Each Weight: 1 kg | Total Weight: 100 kg'],
            ['item_code' => 'SLRS-023', 'name' => 'Cumin Seeds', 'category' => 'Spices', 'sub_category' => 'Whole Spices', 'unit' => 'Kg', 'stock_level' => 2, 'description' => 'Each Weight: 2 kg | Total Weight: 4 kg'],
            ['item_code' => 'SLRS-024', 'name' => 'Curry Powder', 'category' => 'Spices', 'sub_category' => 'Powdered Spices', 'unit' => 'Kg', 'stock_level' => 40, 'description' => 'Each Weight: 1 kg | Total Weight: 40 kg'],
            ['item_code' => 'SLRS-025', 'name' => 'Dates', 'category' => 'Dry Rations', 'sub_category' => 'Sugar & Sweeteners', 'unit' => 'Kg', 'stock_level' => 675, 'description' => 'Each Weight: 1 kg | Total Weight: 675 kg'],
            ['item_code' => 'SLRS-026', 'name' => 'Dehydrated Vegetables', 'category' => 'Dry Rations', 'sub_category' => 'Other', 'unit' => 'Kg', 'stock_level' => 105, 'description' => 'Each Weight: 1 kg | Total Weight: 105 kg'],
            ['item_code' => 'SLRS-027', 'name' => 'Dhal (Mysore)', 'category' => 'Dry Rations', 'sub_category' => 'Grains & Pulses', 'unit' => 'Packets', 'stock_level' => 650, 'description' => 'Each Weight: 0.5 kg | Total Weight: 325 kg'],
            ['item_code' => 'SLRS-028', 'name' => 'Dish Wash Liquid (Liters)', 'category' => 'Mess Supplies', 'sub_category' => 'Cleaning Supplies', 'unit' => 'L', 'stock_level' => 20, 'description' => 'Each Weight: 1 kg | Total Weight: 20 kg'],
            ['item_code' => 'SLRS-029', 'name' => 'Dried Chili Pods', 'category' => 'Spices', 'sub_category' => 'Whole Spices', 'unit' => 'Kg', 'stock_level' => 10, 'description' => 'Each Weight: 1 kg | Total Weight: 10 kg'],
            ['item_code' => 'SLRS-030', 'name' => 'Dried Fish - Katta', 'category' => 'Dry Rations', 'sub_category' => 'Other', 'unit' => 'Kg', 'stock_level' => 125, 'description' => 'Each Weight: 1 kg | Total Weight: 125 kg'],
            ['item_code' => 'SLRS-031', 'name' => 'Dried Fish - Thalapath', 'category' => 'Dry Rations', 'sub_category' => 'Other', 'unit' => 'Kg', 'stock_level' => 125, 'description' => 'Each Weight: 1 kg | Total Weight: 125 kg'],
            ['item_code' => 'SLRS-032', 'name' => 'Drinking Water (5L Bottles)', 'category' => 'Dry Rations', 'sub_category' => 'Beverages', 'unit' => 'Bottles', 'stock_level' => 4741, 'description' => 'Each Weight: 23.969 kg | Total Weight: 28409.033 kg'],
            ['item_code' => 'SLRS-033', 'name' => 'Fennel Seeds', 'category' => 'Spices', 'sub_category' => 'Whole Spices', 'unit' => 'Kg', 'stock_level' => 2, 'description' => 'Each Weight: 2 kg | Total Weight: 4 kg'],
            ['item_code' => 'SLRS-034', 'name' => 'Floor Cleaner / Lysol (Liters)', 'category' => 'Mess Supplies', 'sub_category' => 'Cleaning Supplies', 'unit' => 'L', 'stock_level' => 25, 'description' => 'Each Weight: 0.65 kg | Total Weight: 16.25 kg'],
            ['item_code' => 'SLRS-035', 'name' => 'Fruit Drink Powder (Tang/Colmans)', 'category' => 'Dry Rations', 'sub_category' => 'Beverages', 'unit' => 'Kg', 'stock_level' => 20, 'description' => 'Each Weight: 1 kg | Total Weight: 20 kg'],
            ['item_code' => 'SLRS-036', 'name' => 'Garlic', 'category' => 'Fresh Rations', 'sub_category' => 'Vegetables', 'unit' => 'Kg', 'stock_level' => 250, 'description' => 'Each Weight: 1 kg | Total Weight: 250 kg'],
            ['item_code' => 'SLRS-037', 'name' => 'Goroka (Garcinia)', 'category' => 'Spices', 'sub_category' => 'Whole Spices', 'unit' => 'Kg', 'stock_level' => 20, 'description' => 'Each Weight: 1 kg | Total Weight: 20 kg'],
            ['item_code' => 'SLRS-038', 'name' => 'Green Gram', 'category' => 'Dry Rations', 'sub_category' => 'Grains & Pulses', 'unit' => 'Packets', 'stock_level' => 850, 'description' => 'Each Weight: 0.5 kg | Total Weight: 425 kg'],
            ['item_code' => 'SLRS-039', 'name' => 'Grocery Bag Bundles (7x10)', 'category' => 'Mess Supplies', 'sub_category' => 'Packaging & Disposables', 'unit' => 'Bundles', 'stock_level' => 5, 'description' => 'Each Weight: 0.7 kg | Total Weight: 3.5 kg'],
            ['item_code' => 'SLRS-040', 'name' => 'Jam', 'category' => 'Dry Rations', 'sub_category' => 'Sugar & Sweeteners', 'unit' => 'Bottles', 'stock_level' => 120, 'description' => 'Each Weight: 0.5 kg | Total Weight: 60 kg'],
            ['item_code' => 'SLRS-041', 'name' => 'Knorr Stock Powder', 'category' => 'Spices', 'sub_category' => 'Condiments & Pastes', 'unit' => 'Kg', 'stock_level' => 10, 'description' => 'Each Weight: 1 kg | Total Weight: 10 kg'],
            ['item_code' => 'SLRS-042', 'name' => 'Lunch Sheet Bundles', 'category' => 'Mess Supplies', 'sub_category' => 'Packaging & Disposables', 'unit' => 'Bundles', 'stock_level' => 10, 'description' => 'Each Weight: 0.25 kg | Total Weight: 2.5 kg'],
            ['item_code' => 'SLRS-043', 'name' => 'Macaroni', 'category' => 'Dry Rations', 'sub_category' => 'Pasta & Noodles', 'unit' => 'Kg', 'stock_level' => 150, 'description' => 'Each Weight: 1 kg | Total Weight: 150 kg'],
            ['item_code' => 'SLRS-044', 'name' => 'Maldive Fish', 'category' => 'Spices', 'sub_category' => 'Condiments & Pastes', 'unit' => 'Kg', 'stock_level' => 10, 'description' => 'Each Weight: 1 kg | Total Weight: 10 kg'],
            ['item_code' => 'SLRS-045', 'name' => 'Milk Powder', 'category' => 'Dry Rations', 'sub_category' => 'Beverages', 'unit' => 'Kg', 'stock_level' => 240, 'description' => 'Each Weight: 2 kg | Total Weight: 240 kg'],
            ['item_code' => 'SLRS-046', 'name' => 'Mosquito Coils (Packets)', 'category' => 'Mess Supplies', 'sub_category' => 'Cleaning Supplies', 'unit' => 'Packets', 'stock_level' => 50, 'description' => 'Each Weight: 0.2 kg | Total Weight: 10 kg'],
            ['item_code' => 'SLRS-047', 'name' => 'Mustard Seeds', 'category' => 'Spices', 'sub_category' => 'Whole Spices', 'unit' => 'Kg', 'stock_level' => 2, 'description' => 'Each Weight: 2 kg | Total Weight: 4 kg'],
            ['item_code' => 'SLRS-048', 'name' => 'Noodles (100g Packets)', 'category' => 'Dry Rations', 'sub_category' => 'Pasta & Noodles', 'unit' => 'Packets', 'stock_level' => 3560, 'description' => 'Each Weight: 2.6 kg | Total Weight: 500 kg'],
            ['item_code' => 'SLRS-049', 'name' => 'Oranges (Fruits)', 'category' => 'Fresh Rations', 'sub_category' => 'Fruits', 'unit' => 'Nos', 'stock_level' => 5250, 'description' => 'Each Weight: 0.2 kg | Total Weight: 1050 kg'],
            ['item_code' => 'SLRS-050', 'name' => 'Papadum', 'category' => 'Dry Rations', 'sub_category' => 'Other', 'unit' => 'Kg', 'stock_level' => 75, 'description' => 'Each Weight: 1 kg | Total Weight: 75 kg'],
            ['item_code' => 'SLRS-051', 'name' => 'Peanuts', 'category' => 'Dry Rations', 'sub_category' => 'Grains & Pulses', 'unit' => 'Kg', 'stock_level' => 10, 'description' => 'Each Weight: 1 kg | Total Weight: 10 kg'],
            ['item_code' => 'SLRS-052', 'name' => 'Pepper Powder', 'category' => 'Spices', 'sub_category' => 'Powdered Spices', 'unit' => 'Kg', 'stock_level' => 40, 'description' => 'Each Weight: 1 kg | Total Weight: 40 kg'],
            ['item_code' => 'SLRS-053', 'name' => 'Rice', 'category' => 'Dry Rations', 'sub_category' => 'Grains & Pulses', 'unit' => 'Kg', 'stock_level' => 4799.96, 'description' => 'Each Weight: 2 kg | Total Weight: 4799.96 kg'],
            ['item_code' => 'SLRS-054', 'name' => 'Sago', 'category' => 'Dry Rations', 'sub_category' => 'Grains & Pulses', 'unit' => 'Kg', 'stock_level' => 40, 'description' => 'Each Weight: 1 kg | Total Weight: 40 kg'],
            ['item_code' => 'SLRS-055', 'name' => 'Shopping Bag Bundles', 'category' => 'Mess Supplies', 'sub_category' => 'Packaging & Disposables', 'unit' => 'Bundles', 'stock_level' => 10, 'description' => 'Each Weight: 0.9 kg | Total Weight: 9 kg'],
            ['item_code' => 'SLRS-056', 'name' => 'Soya Meat', 'category' => 'Dry Rations', 'sub_category' => 'Other', 'unit' => 'Packets', 'stock_level' => 156, 'description' => 'Each Weight: 9.58769 kg | Total Weight: 850.39994 kg'],
            ['item_code' => 'SLRS-057', 'name' => 'Soya Sauce (Liters)', 'category' => 'Spices', 'sub_category' => 'Condiments & Pastes', 'unit' => 'L', 'stock_level' => 20, 'description' => 'Each Weight: 1 kg | Total Weight: 20 kg'],
            ['item_code' => 'SLRS-058', 'name' => 'Sponge (Packets)', 'category' => 'Mess Supplies', 'sub_category' => 'Cleaning Supplies', 'unit' => 'Packets', 'stock_level' => 50, 'description' => 'Each Weight: 0.1 kg | Total Weight: 5 kg'],
            ['item_code' => 'SLRS-059', 'name' => 'Sprats', 'category' => 'Dry Rations', 'sub_category' => 'Other', 'unit' => 'Kg', 'stock_level' => 250, 'description' => 'Each Weight: 1 kg | Total Weight: 250 kg'],
            ['item_code' => 'SLRS-060', 'name' => 'Sugar', 'category' => 'Dry Rations', 'sub_category' => 'Sugar & Sweeteners', 'unit' => 'Kg', 'stock_level' => 650, 'description' => 'Each Weight: 1.5 kg | Total Weight: 575 kg'],
            ['item_code' => 'SLRS-061', 'name' => 'Table Salt Powder', 'category' => 'Spices', 'sub_category' => 'Condiments & Pastes', 'unit' => 'Kg', 'stock_level' => 200, 'description' => 'Each Weight: 1 kg | Total Weight: 200 kg'],
            ['item_code' => 'SLRS-062', 'name' => 'Tamarind', 'category' => 'Spices', 'sub_category' => 'Condiments & Pastes', 'unit' => 'Kg', 'stock_level' => 10, 'description' => 'Each Weight: 1 kg | Total Weight: 10 kg'],
            ['item_code' => 'SLRS-063', 'name' => 'Tea Leaves', 'category' => 'Dry Rations', 'sub_category' => 'Beverages', 'unit' => 'Kg', 'stock_level' => 50, 'description' => 'Each Weight: 1 kg | Total Weight: 50 kg'],
            ['item_code' => 'SLRS-064', 'name' => 'Tomato Sauce (Liters)', 'category' => 'Spices', 'sub_category' => 'Condiments & Pastes', 'unit' => 'L', 'stock_level' => 50, 'description' => 'Each Weight: 1 kg | Total Weight: 50 kg'],
            ['item_code' => 'SLRS-065', 'name' => 'Turmeric Powder', 'category' => 'Spices', 'sub_category' => 'Powdered Spices', 'unit' => 'Kg', 'stock_level' => 10, 'description' => 'Each Weight: 1 kg | Total Weight: 10 kg'],
            ['item_code' => 'SLRS-066', 'name' => 'Vinegar (750ml Bottles)', 'category' => 'Spices', 'sub_category' => 'Condiments & Pastes', 'unit' => 'Bottles', 'stock_level' => 10, 'description' => 'Each Weight: 7.5 kg | Total Weight: 75 kg'],
            ['item_code' => 'SLRS-067', 'name' => 'Wheat Flour', 'category' => 'Dry Rations', 'sub_category' => 'Flours & Baking', 'unit' => 'Kg', 'stock_level' => 600, 'description' => 'Each Weight: 1 kg | Total Weight: 600 kg'],
            ['item_code' => 'SLRS-068', 'name' => 'White Paper', 'category' => 'Mess Supplies', 'sub_category' => 'Packaging & Disposables', 'unit' => 'Packets', 'stock_level' => 10, 'description' => 'Each Weight: 0.5 kg | Total Weight: 5 kg'],
            ['item_code' => 'SLRS-069', 'name' => 'Yeast', 'category' => 'Dry Rations', 'sub_category' => 'Flours & Baking', 'unit' => 'Kg', 'stock_level' => 3, 'description' => 'Each Weight: 1 kg | Total Weight: 3 kg'],
        ];

        foreach ($items as $data) {
            $item = RationItem::create($data);
            RationBatch::create([
                'ration_item_id' => $item->id,
                'initial_quantity' => $data['stock_level'],
                'remaining_quantity' => $data['stock_level'],
            ]);
        }
    }
}
