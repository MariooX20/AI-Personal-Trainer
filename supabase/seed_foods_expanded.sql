-- =====================================================================
-- FitCoach Expanded Food Database (Common Middle Eastern & Gym Foods)
-- Run in Supabase SQL Editor.
-- Idempotent: Skips foods that already exist by English or Arabic name.
-- =====================================================================

insert into public.foods (name_ar, name_en, kcal, protein, carbs, fat, serving_g, source, verified)
select x.name_ar, x.name_en, x.kcal, x.protein, x.carbs, x.fat, x.serving_g, x.source, x.verified
from (values
  -- Fast food & Potatoes
  ('بطاطس مقلية (صوابع)', 'French fries', 312, 3.4, 41.4, 15.0, 100, 'USDA:11403', true),
  ('بطاطس في الإيرفراير', 'Air-fried potatoes', 140, 2.8, 28.0, 2.0, 150, 'estimate', false),
  ('بطاطا حلوة مشوية', 'Baked sweet potato', 90, 2.0, 20.7, 0.2, 150, 'USDA:168483', true),

  -- Popular Egyptian Dishes
  ('كشري مصري', 'Egyptian koshary', 165, 5.5, 30.0, 2.8, 350, 'estimate', false),
  ('شاورما فراخ', 'Chicken shawarma', 180, 22.0, 3.5, 9.0, 150, 'estimate', false),
  ('شاورما لحمة', 'Beef shawarma', 235, 21.0, 4.0, 15.0, 150, 'estimate', false),
  ('حواوشي بلدي', 'Egyptian hawawshi', 285, 12.0, 26.0, 15.0, 180, 'estimate', false),
  ('ملوخية مطبوخة', 'Cooked molokhia', 45, 2.5, 5.5, 1.8, 200, 'estimate', false),
  ('كفتة مشوية', 'Grilled beef kofta', 240, 18.5, 4.0, 16.5, 100, 'estimate', false),
  ('بانيه دجاج مقلي', 'Fried chicken pane', 260, 24.0, 12.0, 13.0, 120, 'estimate', false),
  ('بانيه دجاج مشوي', 'Grilled chicken pane', 165, 31.0, 0.0, 3.6, 120, 'USDA:171077', true),
  ('كبدة إسكندراني', 'Alexandrian beef liver', 190, 23.0, 4.5, 9.0, 150, 'estimate', false),
  ('محشي ورق عنب', 'Stuffed grape leaves (Mahshi)', 155, 3.0, 22.0, 6.0, 150, 'estimate', false),
  ('محشي كرنب', 'Stuffed cabbage (Mahshi)', 135, 2.8, 19.0, 5.5, 150, 'estimate', false),
  ('محشي كوسة', 'Stuffed zucchini (Mahshi)', 110, 2.5, 16.0, 4.0, 150, 'estimate', false),
  ('شكشوكة بالبيض', 'Shakshuka with eggs', 110, 6.0, 5.0, 7.5, 150, 'estimate', false),
  ('بابا غنوج', 'Baba ghanoush', 115, 2.5, 8.0, 8.5, 100, 'estimate', false),
  ('طحينة خام', 'Raw sesame tahini', 595, 17.0, 21.0, 54.0, 30, 'USDA:170172', true),
  ('طحينة سلطة جاهزة', 'Tahini salad dip', 240, 6.0, 12.0, 19.0, 50, 'estimate', false),

  -- Proteins & Poultry & Meats
  ('برجر لحم بقري مشوي', 'Grilled beef burger patty', 250, 20.0, 0.0, 18.0, 110, 'USDA:174032', true),
  ('ستيك لحم بقري مشوي', 'Grilled beef steak', 217, 26.1, 0.0, 11.8, 150, 'USDA:174036', true),
  ('لحم مفروم 95% قليل الدسم', 'Lean ground beef 95%', 171, 26.0, 0.0, 7.0, 100, 'USDA:174033', true),
  ('شيش طاووق مشوي', 'Grilled shish tawook', 160, 24.0, 2.0, 6.0, 150, 'estimate', false),
  ('سلمون مشوي', 'Grilled salmon', 206, 22.1, 0.0, 12.3, 150, 'USDA:173687', true),
  ('جمبري مطبوخ / مشوي', 'Cooked shrimp', 99, 24.0, 0.2, 0.3, 100, 'USDA:175180', true),
  ('صدر ديك رومي مدخن', 'Smoked turkey breast', 104, 17.1, 4.2, 2.0, 50, 'USDA:171542', true),
  ('بيض مقلي بسمن/زيت', 'Fried egg', 196, 13.6, 0.8, 15.3, 50, 'USDA:171288', true),
  ('أومليت بيض سادة', 'Plain egg omelet', 154, 10.6, 0.6, 12.0, 100, 'USDA:173424', true),
  ('بياض بيض مسلوق', 'Boiled egg white', 52, 11.0, 0.7, 0.2, 33, 'USDA:172184', true),
  ('سكوب واي بروتين', 'Whey protein scoop', 390, 80.0, 6.0, 4.0, 30, 'estimate', false),

  -- Dairy & Cheeses
  ('زبادي يوناني سادة', 'Plain Greek yogurt', 97, 9.0, 3.9, 5.0, 170, 'USDA:170903', true),
  ('لبن خالي الدسم', 'Skim milk', 34, 3.4, 5.0, 0.1, 250, 'USDA:171269', true),
  ('جبنة رومي', 'Roumi cheese', 380, 26.0, 1.5, 30.0, 30, 'estimate', false),
  ('جبنة شيدر', 'Cheddar cheese', 403, 24.9, 1.3, 33.1, 30, 'USDA:173414', true),
  ('جبنة موتزاريلا', 'Mozzarella cheese', 280, 22.2, 2.2, 20.0, 30, 'USDA:173420', true),

  -- Grains, Rices & Breads
  ('أرز مصري بالشعرية', 'Egyptian rice with vermicelli', 150, 2.8, 29.0, 2.5, 150, 'estimate', false),
  ('أرز بسمتي مطبوخ', 'Cooked basmati rice', 121, 3.0, 25.2, 0.4, 150, 'USDA:169756', true),
  ('أرز بني مطبوخ', 'Cooked brown rice', 111, 2.6, 23.0, 0.9, 150, 'USDA:169704', true),
  ('توست أسمر (سن)', 'Whole wheat toast bread', 247, 13.0, 41.0, 3.4, 30, 'USDA:172685', true),
  ('عيش شامي أبيض', 'Shami pita bread', 275, 9.0, 55.0, 1.5, 60, 'estimate', false),
  ('خبز تورتيلا', 'Tortilla wrap', 304, 8.4, 51.0, 7.4, 45, 'USDA:174984', true),
  ('رايس كيك', 'Rice cakes', 387, 8.0, 82.0, 2.8, 10, 'USDA:170691', true),
  ('فشار بدون زيت', 'Air-popped popcorn', 387, 12.9, 77.8, 4.5, 30, 'USDA:171998', true),

  -- Legumes, Soups & Vegetables
  ('شوربة عدس أصفر', 'Yellow lentil soup', 75, 4.5, 12.0, 1.2, 250, 'estimate', false),
  ('فاصوليا بيضاء مطبوخة', 'Cooked white navy beans', 139, 9.7, 25.1, 0.4, 150, 'USDA:175203', true),
  ('فاصوليا خضراء مطبوخة', 'Cooked green beans', 35, 1.9, 7.9, 0.3, 150, 'USDA:169962', true),
  ('بامية بالصلصة', 'Cooked okra with tomato sauce', 55, 2.2, 8.5, 1.5, 150, 'estimate', false),
  ('بسلة وجزر مطبوخة', 'Cooked peas and carrots', 65, 3.5, 12.0, 0.5, 150, 'estimate', false),
  ('خضار سوتيه مشكل', 'Steamed mixed vegetables', 40, 2.0, 7.0, 0.5, 150, 'estimate', false),
  ('سلطة خضراء بلدي', 'Egyptian green salad', 22, 1.2, 4.0, 0.2, 150, 'estimate', false),
  ('ذرة حلوة مسلوقة أو معلبة', 'Sweet corn', 86, 3.2, 19.0, 1.2, 100, 'USDA:169998', true),

  -- Fruits, Nuts & Sweets
  ('بلح سيوة (تمر)', 'Siwi dates', 277, 1.8, 75.0, 0.2, 30, 'USDA:168191', true),
  ('بطيخ', 'Watermelon', 30, 0.6, 7.6, 0.2, 200, 'USDA:167765', true),
  ('فراولة', 'Strawberries', 32, 0.7, 7.7, 0.3, 150, 'USDA:167762', true),
  ('مانجو', 'Mango', 60, 0.8, 15.0, 0.4, 150, 'USDA:169910', true),
  ('أفوكادو', 'Avocado', 160, 2.0, 8.5, 14.7, 100, 'USDA:171705', true),
  ('عسل نحل طبيعي', 'Natural honey', 304, 0.3, 82.4, 0.0, 20, 'USDA:169640', true),
  ('عسل أسود', 'Black honey / molasses', 290, 0.0, 75.0, 0.1, 20, 'estimate', false),
  ('مكسرات مشكلة نيئة', 'Raw mixed nuts', 607, 20.0, 21.0, 54.0, 30, 'USDA:170178', true),
  ('عين جمل (جوز)', 'Walnuts', 654, 15.2, 13.7, 65.2, 30, 'USDA:170187', true),
  ('بذور الشيا', 'Chia seeds', 486, 16.5, 42.1, 30.7, 15, 'USDA:170554', true),
  ('شوكولاتة داكنة 70%', 'Dark chocolate 70%', 598, 7.8, 45.9, 42.6, 25, 'USDA:170273', true),
  ('سمن بلدي', 'Baladi ghee', 884, 0.0, 0.0, 99.5, 10, 'estimate', false),
  ('زبدة طبيعية', 'Butter', 717, 0.9, 0.1, 81.1, 10, 'USDA:173410', true)
) as x(name_ar, name_en, kcal, protein, carbs, fat, serving_g, source, verified)
where not exists (
  select 1 from public.foods f 
  where lower(f.name_en) = lower(x.name_en) 
     or f.name_ar = x.name_ar
);
