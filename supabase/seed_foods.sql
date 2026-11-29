-- Run in SQL Editor. Reference values per 100 g (approximate USDA FoodData Central style values, entered from memory).
-- verified=false on every row: check each against https://fdc.nal.usda.gov before relying on it, then set verified=true.
-- Rows marked 'estimate' have no direct USDA equivalent (e.g. Egyptian baladi bread) and must be replaced with a lab/label value.
insert into public.foods (name_ar,name_en,kcal,protein,carbs,fat,serving_g,source,verified) values
('أرز أبيض مطبوخ','Cooked white rice',130,2.7,28,0.3,150,'usda-approx',false),
('صدور فراخ مطبوخة','Cooked chicken breast',165,31,0,3.6,100,'usda-approx',false),
('بيض مسلوق','Boiled egg',155,12.6,1.1,10.6,50,'usda-approx',false),
('فول مدمس','Cooked fava beans (ful)',110,7.6,19.6,0.4,150,'usda-approx',false),
('طعمية','Falafel (ta''meya)',333,13.3,31.8,17.8,60,'usda-approx',false),
('عيش بلدي','Baladi bread',250,9,50,1.5,80,'estimate',false),
('عيش توست','White toast bread',265,9,49,3.2,30,'usda-approx',false),
('جبنة قريش','Cottage cheese',98,11,3.4,4.3,100,'usda-approx',false),
('مكرونة مطبوخة','Cooked pasta',158,5.8,31,0.9,150,'usda-approx',false),
('لحمة بقري مطبوخة','Cooked lean beef',250,26,0,15,100,'estimate',false),
('بطاطس مسلوقة','Boiled potato',87,1.9,20,0.1,150,'usda-approx',false),
('عدس مطبوخ','Cooked lentils',116,9,20,0.4,150,'usda-approx',false),
('زبادي سادة','Plain yogurt',61,3.5,4.7,3.3,170,'usda-approx',false),
('موز','Banana',89,1.1,23,0.3,120,'usda-approx',false),
('شوفان (جاف)','Oats (dry)',389,16.9,66,6.9,40,'usda-approx',false),
('تونة معلبة بالماء','Canned tuna in water',116,26,0,0.8,100,'usda-approx',false);
