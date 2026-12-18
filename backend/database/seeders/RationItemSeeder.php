<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\RationItem;
use App\Models\RationBatch;

class RationItemSeeder extends Seeder
{
    public function run(): void
    {
        $items = [
            // Fresh Rations - Vegetables
            ['Carrot', 'Fresh Rations', 'Vegetables', 'Kg', 50],
            ['Leeks', 'Fresh Rations', 'Vegetables', 'Kg', 30],
            ['Cabbage', 'Fresh Rations', 'Vegetables', 'Kg', 40],
            ['Tomato', 'Fresh Rations', 'Vegetables', 'Kg', 25],
            ['Potato', 'Fresh Rations', 'Vegetables', 'Kg', 100],
            ['Onion', 'Fresh Rations', 'Vegetables', 'Kg', 80],
            ['Garlic', 'Fresh Rations', 'Vegetables', 'Kg', 15],
            ['Ginger', 'Fresh Rations', 'Vegetables', 'Kg', 10],
            ['Green Chili', 'Fresh Rations', 'Vegetables', 'Kg', 12],
            ['Beans', 'Fresh Rations', 'Vegetables', 'Kg', 20],
            ['Brinjal', 'Fresh Rations', 'Vegetables', 'Kg', 18],
            ['Pumpkin', 'Fresh Rations', 'Vegetables', 'Kg', 45],
            ['Beetroot', 'Fresh Rations', 'Vegetables', 'Kg', 22],
            ['Capsicum', 'Fresh Rations', 'Vegetables', 'Kg', 15],

            // Fresh Rations - Fruits
            ['Apple', 'Fresh Rations', 'Fruits', 'Kg', 30],
            ['Orange', 'Fresh Rations', 'Fruits', 'Kg', 40],
            ['Banana', 'Fresh Rations', 'Fruits', 'Bunches', 15],
            ['Papaya', 'Fresh Rations', 'Fruits', 'Kg', 20],
            ['Mango', 'Fresh Rations', 'Fruits', 'Kg', 25],
            ['Pineapple', 'Fresh Rations', 'Fruits', 'Nos', 10],
            ['Grapes', 'Fresh Rations', 'Fruits', 'Kg', 12],
            ['Watermelon', 'Fresh Rations', 'Fruits', 'Kg', 35],

            // Fresh Rations - Meat & Poultry
            ['Chicken', 'Fresh Rations', 'Poultry', 'Kg', 150],
            ['Beef', 'Fresh Rations', 'Meat', 'Kg', 80],
            ['Mutton', 'Fresh Rations', 'Meat', 'Kg', 30],
            ['Pork', 'Fresh Rations', 'Meat', 'Kg', 40],
            
            // Fresh Rations - Fish & Seafood
            ['Tuna Fish', 'Fresh Rations', 'Fish & Seafood', 'Kg', 60],
            ['Seer Fish', 'Fresh Rations', 'Fish & Seafood', 'Kg', 25],
            ['Prawns', 'Fresh Rations', 'Fish & Seafood', 'Kg', 15],
            ['Cuttlefish', 'Fresh Rations', 'Fish & Seafood', 'Kg', 20],
            ['Sprats', 'Fresh Rations', 'Fish & Seafood', 'Kg', 10],

            // Fresh Rations - Dairy & Eggs
            ['Eggs', 'Fresh Rations', 'Dairy & Eggs', 'Nos', 500],
            ['Fresh Milk', 'Fresh Rations', 'Dairy & Eggs', 'L', 50],
            ['Cheese', 'Fresh Rations', 'Dairy & Eggs', 'Kg', 10],
            ['Butter', 'Fresh Rations', 'Dairy & Eggs', 'Kg', 15],
            ['Yoghurt', 'Fresh Rations', 'Dairy & Eggs', 'Nos', 100],

            // Dry Rations - Grains & Pulses
            ['Samba Rice', 'Dry Rations', 'Grains & Pulses', 'Kg', 500],
            ['Nadu Rice', 'Dry Rations', 'Grains & Pulses', 'Kg', 400],
            ['Basmati Rice', 'Dry Rations', 'Grains & Pulses', 'Kg', 100],
            ['Red Raw Rice', 'Dry Rations', 'Grains & Pulses', 'Kg', 200],
            ['Mysore Dhal', 'Dry Rations', 'Grains & Pulses', 'Kg', 150],
            ['Green Gram', 'Dry Rations', 'Grains & Pulses', 'Kg', 50],
            ['Chickpeas', 'Dry Rations', 'Grains & Pulses', 'Kg', 60],
            ['Cowpea', 'Dry Rations', 'Grains & Pulses', 'Kg', 40],

            // Dry Rations - Flours & Baking
            ['Wheat Flour', 'Dry Rations', 'Flours & Baking', 'Kg', 300],
            ['Rice Flour', 'Dry Rations', 'Flours & Baking', 'Kg', 50],
            ['Kurakkan Flour', 'Dry Rations', 'Flours & Baking', 'Kg', 20],
            ['Baking Powder', 'Dry Rations', 'Flours & Baking', 'Tins', 10],
            ['Yeast', 'Dry Rations', 'Flours & Baking', 'Packets', 20],

            // Dry Rations - Sugar & Sweeteners
            ['White Sugar', 'Dry Rations', 'Sugar & Sweeteners', 'Kg', 200],
            ['Brown Sugar', 'Dry Rations', 'Sugar & Sweeteners', 'Kg', 100],
            ['Jaggery', 'Dry Rations', 'Sugar & Sweeteners', 'Kg', 30],
            ['Honey', 'Dry Rations', 'Sugar & Sweeteners', 'Bottles', 5],

            // Dry Rations - Beverages
            ['Tea Leaves', 'Dry Rations', 'Beverages', 'Kg', 50],
            ['Coffee Powder', 'Dry Rations', 'Beverages', 'Kg', 15],
            ['Milk Powder', 'Dry Rations', 'Beverages', 'Kg', 100],
            ['Milo', 'Dry Rations', 'Beverages', 'Kg', 25],
            ['Cordial', 'Dry Rations', 'Beverages', 'Bottles', 20],

            // Dry Rations - Canned Goods
            ['Canned Fish (Salmon)', 'Dry Rations', 'Canned Goods', 'Tins', 200],
            ['Baked Beans', 'Dry Rations', 'Canned Goods', 'Tins', 50],
            ['Canned Fruits', 'Dry Rations', 'Canned Goods', 'Tins', 30],

            // Dry Rations - Pasta & Noodles
            ['Macaroni', 'Dry Rations', 'Pasta & Noodles', 'Kg', 40],
            ['Spaghetti', 'Dry Rations', 'Pasta & Noodles', 'Kg', 30],
            ['Instant Noodles', 'Dry Rations', 'Pasta & Noodles', 'Packets', 500],

            // Spices - Whole Spices
            ['Cinnamon Sticks', 'Spices', 'Whole Spices', 'Kg', 5],
            ['Cardamom', 'Spices', 'Whole Spices', 'Kg', 2],
            ['Cloves', 'Spices', 'Whole Spices', 'Kg', 1],
            ['Black Pepper Seeds', 'Spices', 'Whole Spices', 'Kg', 10],
            ['Cumin Seeds', 'Spices', 'Whole Spices', 'Kg', 4],
            ['Mustard Seeds', 'Spices', 'Whole Spices', 'Kg', 5],
            ['Fenugreek', 'Spices', 'Whole Spices', 'Kg', 3],
            ['Coriander Seeds', 'Spices', 'Whole Spices', 'Kg', 8],

            // Spices - Powdered Spices
            ['Chili Powder', 'Spices', 'Powdered Spices', 'Kg', 25],
            ['Roasted Curry Powder', 'Spices', 'Powdered Spices', 'Kg', 20],
            ['Unroasted Curry Powder', 'Spices', 'Powdered Spices', 'Kg', 15],
            ['Turmeric Powder', 'Spices', 'Powdered Spices', 'Kg', 10],
            ['Pepper Powder', 'Spices', 'Powdered Spices', 'Kg', 8],
            ['Cinnamon Powder', 'Spices', 'Powdered Spices', 'Kg', 3],

            // Spices - Herbs
            ['Curry Leaves', 'Spices', 'Herbs', 'Bunches', 50],
            ['Pandanus (Rampe)', 'Spices', 'Herbs', 'Bunches', 40],
            ['Lemongrass', 'Spices', 'Herbs', 'Bunches', 30],
            ['Mint Leaves', 'Spices', 'Herbs', 'Bunches', 10],

            // Spices - Condiments & Pastes
            ['Salt', 'Spices', 'Condiments & Pastes', 'Kg', 100],
            ['Vinegar', 'Spices', 'Condiments & Pastes', 'Bottles', 30],
            ['Soy Sauce', 'Spices', 'Condiments & Pastes', 'Bottles', 20],
            ['Tomato Sauce', 'Spices', 'Condiments & Pastes', 'Bottles', 25],
            ['Chili Sauce', 'Spices', 'Condiments & Pastes', 'Bottles', 25],
            ['Tamarind Paste', 'Spices', 'Condiments & Pastes', 'Kg', 5],
            ['Goraka Paste', 'Spices', 'Condiments & Pastes', 'Kg', 4],
            ['Coconut Oil', 'Spices', 'Condiments & Pastes', 'L', 100],
            ['Margarine', 'Spices', 'Condiments & Pastes', 'Kg', 20],
            ['Chicken Stock Cubes', 'Spices', 'Condiments & Pastes', 'Packets', 100]
        ];

        foreach ($items as $data) {
            $item = RationItem::firstOrCreate(
                ['name' => $data[0]],
                [
                    'category' => $data[1],
                    'sub_category' => $data[2],
                    'unit' => $data[3],
                    'stock_level' => $data[4],
                    'description' => 'Automatically seeded item.'
                ]
            );

            // Add batch if newly created
            if ($item->wasRecentlyCreated) {
                RationBatch::create([
                    'ration_item_id' => $item->id,
                    'initial_quantity' => $data[4],
                    'remaining_quantity' => $data[4]
                ]);
            }
        }
    }
}
