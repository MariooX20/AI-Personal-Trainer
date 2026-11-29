-- Run ONCE after seed_foods.sql (running twice creates duplicates). Same caveat: approximate USDA-style values from memory, verified=false.
insert into public.foods (name_ar,name_en,kcal,protein,carbs,fat,serving_g,source,verified) values
('لبن كامل الدسم','Whole milk',61,3.2,4.8,3.3,250,'usda-approx',false),
('جبنة بيضاء (فيتا)','Feta cheese',264,14,4,21,30,'usda-approx',false),
('زيت زيتون','Olive oil',884,0,0,100,14,'usda-approx',false),
('سمك بلطي مطبوخ','Cooked tilapia',128,26,0,2.7,100,'usda-approx',false),
('تفاح','Apple',52,0.3,14,0.2,180,'usda-approx',false),
('برتقال','Orange',47,0.9,12,0.1,130,'usda-approx',false),
('خيار','Cucumber',15,0.7,3.6,0.1,100,'usda-approx',false),
('طماطم','Tomato',18,0.9,3.9,0.2,120,'usda-approx',false),
('بطاطا حلوة مسلوقة','Boiled sweet potato',76,1.4,18,0.1,150,'usda-approx',false),
('لوز','Almonds',579,21,22,50,28,'usda-approx',false),
('زبدة فول سوداني','Peanut butter',588,25,20,50,32,'usda-approx',false),
('حمص مطبوخ','Cooked chickpeas',164,8.9,27,2.6,150,'usda-approx',false);
