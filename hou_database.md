# 数据库文档 · 汽车之家 PC 端模仿与制作

姓名：侯雅月 | 学号：24001010428
数据库：Supabase（PostgreSQL） | 项目 ref：ndplimhfdiqahtpjawwj
说明：本文件为追加式记录，每次建表、改表或插入数据后按执行顺序追加 SQL，不覆盖历史内容。

---

## 2026-12-07 建表、索引、RLS、统计函数（migration: hou_autohome_schema）

```sql
-- 清理历史测试表（均为空表，已被新模型替代）
drop table if exists public.hou_chat_message cascade;
drop table if exists public.hou_test_car cascade;
drop table if exists public.hou_news cascade;
drop table if exists public.hou_supabase_news cascade;

-- 用户档案表
create table public.hou_profiles (
  hou_id uuid primary key,
  hou_nickname text not null,
  hou_phone text,
  hou_role text not null default 'user' check (hou_role in ('user','admin')),
  hou_status text not null default 'active' check (hou_status in ('active','disabled')),
  hou_created_at timestamptz not null default now()
);

-- 车型表
create table public.hou_car (
  hou_id bigint generated always as identity primary key,
  hou_brand text not null,
  hou_series text not null,
  hou_price numeric(10,2) not null check (hou_price > 0),
  hou_cover text not null default '',
  hou_config jsonb not null default '{}'::jsonb,
  hou_is_hot boolean not null default false,
  hou_car_type text not null check (hou_car_type in ('SUV','轿车','MPV')),
  hou_displacement numeric(4,1) not null default 0,
  hou_ai_comment text,
  hou_view_count integer not null default 0 check (hou_view_count >= 0),
  hou_create_time timestamptz not null default now()
);

-- 资讯表
create table public.hou_article (
  hou_id bigint generated always as identity primary key,
  hou_title text not null,
  hou_cover text not null default '',
  hou_content text not null default '',
  hou_category text not null check (hou_category in ('新车','行业','导购','评测','用车')),
  hou_view_count integer not null default 0 check (hou_view_count >= 0),
  hou_create_time timestamptz not null default now()
);

-- 聊天会话表
create table public.hou_chat_session (
  hou_id bigint generated always as identity primary key,
  hou_user_id uuid,
  hou_title text not null default '新的对话',
  hou_created_at timestamptz not null default now()
);

-- 聊天消息表
create table public.hou_chat_message (
  hou_id bigint generated always as identity primary key,
  hou_session_id bigint not null references public.hou_chat_session(hou_id) on delete cascade,
  hou_role text not null check (hou_role in ('user','assistant')),
  hou_content text not null check (length(hou_content) > 0),
  hou_created_at timestamptz not null default now()
);

-- 索引
create index hou_idx_car_price on public.hou_car (hou_price);
create index hou_idx_car_type on public.hou_car (hou_car_type);
create index hou_idx_car_create_time on public.hou_car (hou_create_time desc);
create index hou_idx_car_view on public.hou_car (hou_view_count desc);
create index hou_idx_article_category on public.hou_article (hou_category);
create index hou_idx_article_create_time on public.hou_article (hou_create_time desc);
create index hou_idx_chat_message_session on public.hou_chat_message (hou_session_id);

-- 管理员判断函数
create or replace function public.hou_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.hou_profiles
    where hou_id = auth.uid() and hou_role = 'admin'
  );
$$;

-- 开启 RLS
alter table public.hou_profiles enable row level security;
alter table public.hou_car enable row level security;
alter table public.hou_article enable row level security;
alter table public.hou_chat_session enable row level security;
alter table public.hou_chat_message enable row level security;

-- hou_profiles 策略
create policy hou_profiles_select_self on public.hou_profiles
  for select using (hou_id = auth.uid() or public.hou_is_admin());
create policy hou_profiles_insert_self on public.hou_profiles
  for insert with check (hou_id = auth.uid());
create policy hou_profiles_update_self on public.hou_profiles
  for update using (hou_id = auth.uid()) with check (hou_id = auth.uid());

-- hou_car 策略：匿名只读，管理员可写
create policy hou_car_select_all on public.hou_car for select using (true);
create policy hou_car_insert_admin on public.hou_car for insert with check (public.hou_is_admin());
create policy hou_car_update_admin on public.hou_car for update using (public.hou_is_admin()) with check (public.hou_is_admin());
create policy hou_car_delete_admin on public.hou_car for delete using (public.hou_is_admin());

-- hou_article 策略：匿名只读，管理员可写
create policy hou_article_select_all on public.hou_article for select using (true);
create policy hou_article_insert_admin on public.hou_article for insert with check (public.hou_is_admin());
create policy hou_article_update_admin on public.hou_article for update using (public.hou_is_admin()) with check (public.hou_is_admin());
create policy hou_article_delete_admin on public.hou_article for delete using (public.hou_is_admin());

-- 聊天表策略：仅本人可读写
create policy hou_chat_session_select_self on public.hou_chat_session for select using (hou_user_id = auth.uid());
create policy hou_chat_session_insert_self on public.hou_chat_session for insert with check (hou_user_id = auth.uid());
create policy hou_chat_session_update_self on public.hou_chat_session for update using (hou_user_id = auth.uid()) with check (hou_user_id = auth.uid());
create policy hou_chat_session_delete_self on public.hou_chat_session for delete using (hou_user_id = auth.uid());

create policy hou_chat_message_select_self on public.hou_chat_message for select using (
  exists (select 1 from public.hou_chat_session s where s.hou_id = hou_session_id and s.hou_user_id = auth.uid())
);
create policy hou_chat_message_insert_self on public.hou_chat_message for insert with check (
  exists (select 1 from public.hou_chat_session s where s.hou_id = hou_session_id and s.hou_user_id = auth.uid())
);

-- 统计函数
create or replace function public.hou_stat_overview()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with car_type as (
    select hou_car_type as name, count(*)::int as value from public.hou_car group by 1 order by 2 desc
  ),
  article_category as (
    select hou_category as name, count(*)::int as value from public.hou_article group by 1 order by 2 desc
  ),
  last7 as (
    select to_char(d.day, 'MM-DD') as label,
      (select count(*) from public.hou_car c where c.hou_create_time::date = d.day)::int as car_count,
      (select count(*) from public.hou_article a where a.hou_create_time::date = d.day)::int as article_count
    from generate_series(current_date - interval '6 days', current_date, interval '1 day') as d(day)
  ),
  hot as (
    select hou_brand as brand, hou_series as series, hou_price as price, hou_view_count as views
    from public.hou_car order by hou_is_hot desc, hou_view_count desc limit 5
  )
  select jsonb_build_object(
    'total_car', (select count(*) from public.hou_car),
    'total_article', (select count(*) from public.hou_article),
    'total_user', (select count(*) from public.hou_profiles),
    'total_chat', (select count(*) from public.hou_chat_message),
    'car_type', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'value', value)), '[]'::jsonb) from car_type),
    'article_category', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'value', value)), '[]'::jsonb) from article_category),
    'last7', (select coalesce(jsonb_agg(jsonb_build_object('label', label, 'car', car_count, 'article', article_count) order by label), '[]'::jsonb) from last7),
    'hot_car', (select coalesce(jsonb_agg(jsonb_build_object('brand', brand, 'series', series, 'price', price, 'views', views)), '[]'::jsonb) from hot)
  );
$$;

grant execute on function public.hou_stat_overview() to anon, authenticated;

-- 新用户注册自动建档
create or replace function public.hou_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.hou_profiles (hou_id, hou_nickname, hou_phone, hou_role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'hou_nickname', split_part(coalesce(new.email, '车主'), '@', 1)),
    new.raw_user_meta_data ->> 'hou_phone',
    'user'
  )
  on conflict (hou_id) do nothing;
  return new;
end;
$$;

drop trigger if exists hou_on_auth_user_created on auth.users;
create trigger hou_on_auth_user_created
after insert on auth.users
for each row execute function public.hou_handle_new_user();
```

## 2026-12-07 模拟数据（migration: hou_seed_mock_data）

每张业务表 20 条数据，完整 INSERT 语句如下。

```sql
-- 车型 20 条
insert into public.hou_car (hou_brand, hou_series, hou_price, hou_cover, hou_config, hou_is_hot, hou_car_type, hou_displacement, hou_ai_comment, hou_view_count, hou_create_time) values
('比亚迪','汉EV',21.98,'hou_car_01.svg','{"hou_seats":5,"hou_fuel":"纯电","hou_power":"180kW","hou_range":"715km","hou_gearbox":"单速","hou_highlight":"刀片电池"}',true,'轿车',0.0,E'优点：刀片电池安全性高，续航扎实，车内静谧性与后排空间表现出色。\n缺点：车机偶有卡顿，高速能耗偏高。\n适合人群：注重安全与用车成本的城市家庭用户。',9821,now() - interval '18 days'),
('比亚迪','宋PLUS DM-i',15.98,'hou_car_02.svg','{"hou_seats":5,"hou_fuel":"插混","hou_power":"145kW","hou_range":"1100km","hou_gearbox":"E-CVT","hou_highlight":"亏电油耗低"}',true,'SUV',1.5,E'优点：亏电油耗低，空间宽敞，配置丰富，家用成本控制优秀。\n缺点：高速再加速能力一般，悬架偏软。\n适合人群：日常通勤为主、偶尔长途的三口之家。',12450,now() - interval '17 days'),
('特斯拉','Model Y',26.39,'hou_car_03.svg','{"hou_seats":5,"hou_fuel":"纯电","hou_power":"220kW","hou_range":"688km","hou_gearbox":"单速","hou_highlight":"智能驾驶辅助"}',true,'SUV',0.0,E'优点：三电效率高，智能驾驶辅助成熟，储物空间灵活。\n缺点：内饰用料简单，底盘隔音一般。\n适合人群：看重科技体验与充电便利性的年轻用户。',15680,now() - interval '16 days'),
('大众','途观L',22.99,'hou_car_04.svg','{"hou_seats":5,"hou_fuel":"汽油","hou_power":"137kW","hou_gearbox":"7DCT","hou_length":"4735mm","hou_highlight":"德系底盘"}',true,'SUV',2.0,E'优点：底盘扎实，高速行驶稳定性好，品牌保值率高。\n缺点：内饰设计偏保守，低速顿挫偶有出现。\n适合人群：重视驾驶质感与品牌口碑的家庭用户。',8630,now() - interval '15 days'),
('丰田','凯美瑞',17.98,'hou_car_05.svg','{"hou_seats":5,"hou_fuel":"汽油","hou_power":"131kW","hou_gearbox":"CVT","hou_length":"4885mm","hou_highlight":"可靠耐用"}',true,'轿车',2.0,E'优点：可靠性高，保养便宜，乘坐舒适，保值率优秀。\n缺点：动力响应平淡，车机功能较少。\n适合人群：追求省心耐用与低用车成本的家用消费者。',11200,now() - interval '14 days'),
('本田','CR-V',18.59,'hou_car_06.svg','{"hou_seats":5,"hou_fuel":"汽油","hou_power":"142kW","hou_gearbox":"CVT","hou_length":"4703mm","hou_highlight":"空间魔术师"}',true,'SUV',1.5,E'优点：空间利用率高，油耗经济，乘坐舒适性好。\n缺点：隔音表现一般，内饰塑料感偏强。\n适合人群：注重空间与实用性的家庭用户。',9410,now() - interval '13 days'),
('吉利','星越L',13.72,'hou_car_07.svg','{"hou_seats":5,"hou_fuel":"汽油","hou_power":"160kW","hou_gearbox":"8AT","hou_length":"4770mm","hou_highlight":"CMA架构"}',true,'SUV',2.0,E'优点：配置越级，空间大，动力总成成熟，性价比高。\n缺点：市区油耗偏高，品牌溢价能力一般。\n适合人群：预算有限但追求大空间与高配置的家庭。',7890,now() - interval '12 days'),
('长安','CS75 PLUS',12.29,'hou_car_08.svg','{"hou_seats":5,"hou_fuel":"汽油","hou_power":"138kW","hou_gearbox":"8AT","hou_length":"4700mm","hou_highlight":"蓝鲸动力"}',false,'SUV',1.5,E'优点：动力充沛，内饰质感好，配置丰富，价格友好。\n缺点：高速风噪略大，底盘滤震偏硬。\n适合人群：首次购车的年轻家庭用户。',6520,now() - interval '11 days'),
('理想','L7',31.98,'hou_car_09.svg','{"hou_seats":5,"hou_fuel":"增程","hou_power":"330kW","hou_range":"1315km","hou_gearbox":"单速","hou_highlight":"大五座SUV"}',true,'SUV',1.5,E'优点：舒适性出色，空间宽敞，智能化体验完善。\n缺点：车身尺寸大，城市停车不便，价格偏高。\n适合人群：注重家庭出行品质的中高收入用户。',13870,now() - interval '10 days'),
('蔚来','ES6',33.80,'hou_car_10.svg','{"hou_seats":5,"hou_fuel":"纯电","hou_power":"360kW","hou_range":"625km","hou_gearbox":"单速","hou_highlight":"换电服务"}',false,'SUV',0.0,E'优点：换电补能便捷，服务体验好，用料与做工扎实。\n缺点：购车门槛高，续航受气温影响明显。\n适合人群：充电条件有限但认可服务价值的中高端用户。',7420,now() - interval '9 days'),
('小鹏','G6',20.99,'hou_car_11.svg','{"hou_seats":5,"hou_fuel":"纯电","hou_power":"218kW","hou_range":"755km","hou_gearbox":"单速","hou_highlight":"800V高压平台"}',true,'SUV',0.0,E'优点：800V平台充电快，智能驾驶能力突出，空间表现好。\n缺点：品牌渠道覆盖有限，内饰细节仍需打磨。\n适合人群：追求智能科技与快充体验的年轻用户。',8830,now() - interval '8 days'),
('问界','M7',24.98,'hou_car_12.svg','{"hou_seats":5,"hou_fuel":"增程","hou_power":"200kW","hou_range":"1300km","hou_gearbox":"单速","hou_highlight":"鸿蒙座舱"}',true,'SUV',1.5,E'优点：鸿蒙座舱流畅，空间大，增程无里程焦虑。\n缺点：车身较重，操控感一般。\n适合人群：看重智能座舱与长途出行便利的家庭。',11960,now() - interval '7 days'),
('宝马','3系',29.99,'hou_car_13.svg','{"hou_seats":5,"hou_fuel":"汽油","hou_power":"135kW","hou_gearbox":"8AT","hou_length":"4829mm","hou_highlight":"后驱操控"}',false,'轿车',2.0,E'优点：操控精准，品牌价值高，动力总成匹配成熟。\n缺点：后排空间一般，选装配置价格高。\n适合人群：重视驾驶乐趣与品牌调性的用户。',10120,now() - interval '6 days'),
('奔驰','C级',33.48,'hou_car_14.svg','{"hou_seats":5,"hou_fuel":"汽油","hou_power":"125kW","hou_gearbox":"9AT","hou_length":"4882mm","hou_highlight":"豪华内饰"}',false,'轿车',1.5,E'优点：内饰豪华感强，乘坐舒适，品牌认可度高。\n缺点：动力偏弱，维修保养成本高。\n适合人群：注重品牌与乘坐体验的商务及家庭用户。',9760,now() - interval '5 days'),
('奥迪','A4L',32.18,'hou_car_15.svg','{"hou_seats":5,"hou_fuel":"汽油","hou_power":"140kW","hou_gearbox":"7DCT","hou_length":"4858mm","hou_highlight":"quattro四驱"}',false,'轿车',2.0,E'优点：终端优惠大，底盘质感好，科技配置丰富。\n缺点：内饰设计老旧，双离合低速偶尔顿挫。\n适合人群：追求豪华品牌性价比的理性消费者。',8340,now() - interval '4 days'),
('别克','GL8',23.29,'hou_car_16.svg','{"hou_seats":7,"hou_fuel":"汽油","hou_power":"174kW","hou_gearbox":"9AT","hou_length":"5238mm","hou_highlight":"商务MPV标杆"}',true,'MPV',2.0,E'优点：第二排舒适性极佳，空间大，商务接待体面。\n缺点：油耗偏高，车身大不便停车。\n适合人群：有商务接待或多人口家庭出行需求的用户。',7650,now() - interval '3 days'),
('丰田','赛那',30.98,'hou_car_17.svg','{"hou_seats":7,"hou_fuel":"混动","hou_power":"183kW","hou_gearbox":"E-CVT","hou_length":"5165mm","hou_highlight":"混动省油"}',false,'MPV',2.5,E'优点：混动油耗低，空间灵活，可靠性好。\n缺点：内饰用料一般，隔音表现中规中矩。\n适合人群：多孩家庭与长途自驾爱好者。',6180,now() - interval '2 days'),
('五菱','凯捷',8.58,'hou_car_18.svg','{"hou_seats":6,"hou_fuel":"汽油","hou_power":"108kW","hou_gearbox":"CVT","hou_length":"4875mm","hou_highlight":"亲民六座"}',false,'MPV',1.5,E'优点：价格亲民，六座布局实用，空间灵活。\n缺点：动力偏弱，隔音与用料一般。\n适合人群：预算有限的多人家庭与个体商户。',5240,now() - interval '1 day'),
('日产','轩逸',9.98,'hou_car_19.svg','{"hou_seats":5,"hou_fuel":"汽油","hou_power":"99kW","hou_gearbox":"CVT","hou_length":"4652mm","hou_highlight":"省油舒适"}',false,'轿车',1.6,E'优点：油耗低，座椅舒适，保养成本便宜。\n缺点：动力弱，配置水平偏低。\n适合人群：城市代步与首次购车用户。',10230,now() - interval '20 hours'),
('奇瑞','瑞虎8',9.88,'hou_car_20.svg','{"hou_seats":5,"hou_fuel":"汽油","hou_power":"145kW","hou_gearbox":"7DCT","hou_length":"4700mm","hou_highlight":"发动机技术"}',false,'SUV',1.6,E'优点：动力强劲，空间大，价格实惠。\n缺点：内饰做工一般，保值率偏低。\n适合人群：注重动力与空间的务实家庭。',5890,now() - interval '12 hours');

-- 资讯 20 条
insert into public.hou_article (hou_title, hou_cover, hou_content, hou_category, hou_view_count, hou_create_time) values
('2026款比亚迪汉EV上市：续航再升级', 'hou_article_01.svg', E'2026款比亚迪汉EV正式上市，新车在电池与电驱系统上进行了升级，CLTC续航最高可达715公里。\n外观延续龙颜设计语言，内饰换装更大尺寸中控屏，并优化了车机流畅度。官方表示，新车的快充能力也有提升，30%至80%补能时间进一步缩短。\n对于注重安全与用车成本的家庭用户而言，汉EV依旧是20万级纯电轿车的有力选择。', '新车', 3280, now() - interval '19 days'),
('新能源渗透率持续提升，混动车型成新增长点', 'hou_article_02.svg', E'最新行业数据显示，新能源乘用车渗透率继续提升，其中插电混动与增程车型增速明显。\n分析认为，补能便利性与续航焦虑仍是消费者关注重点，混动车型兼顾油耗与长途能力，因而受到家庭用户青睐。\n多家自主品牌正在加快混动产品布局，预计明年市场竞争将更加激烈。', '行业', 2410, now() - interval '18 days'),
('20万级家用SUV怎么选？这四款值得关注', 'hou_article_03.svg', E'预算20万左右选购家用SUV，空间、油耗与可靠性是核心考量。\n比亚迪宋PLUS DM-i胜在用车成本，本田CR-V空间利用率突出，吉利星越L配置越级，大众途观L底盘扎实。\n建议消费者结合充电条件与通勤里程试驾对比，重点关注后排空间与后备厢实用性。', '导购', 4120, now() - interval '17 days'),
('实测特斯拉Model Y：高速能耗与辅助驾驶表现', 'hou_article_04.svg', E'本次实测覆盖城市与高速路况，Model Y在城市工况下能耗表现稳定，高速巡航时能耗有所上升。\n智能驾驶辅助在车道保持与跟车方面表现成熟，但复杂路况仍需驾驶员接管。\n整体来看，Model Y依旧适合充电条件良好的科技型用户。', '评测', 3860, now() - interval '16 days'),
('冬季用车指南：纯电车型如何提升续航', 'hou_article_05.svg', E'低温环境下电池活性下降，纯电车型续航普遍缩水。建议提前开启电池预热，尽量使用座椅加热替代空调暖风。\n停车时优先选择地下车库，避免长时间低温静置。\n合理规划补能路线，保持电量在20%至80%区间，有助于延长电池寿命。', '用车', 1980, now() - interval '15 days'),
('理想L7改款消息曝光，舒适配置再升级', 'hou_article_06.svg', E'有消息称理想L7将迎来改款，新车有望在座椅舒适性与智能座舱方面进一步升级。\n作为大五座SUV，L7凭借空间与舒适性获得家庭用户认可。\n业内预计，改款车型将继续强化家庭出行场景的产品定位。', '新车', 2740, now() - interval '14 days'),
('自主品牌向上突破，30万级市场竞争加剧', 'hou_article_07.svg', E'随着自主品牌在智能化与电动化领域持续投入，30万级市场正成为新的竞争焦点。\n理想、蔚来、问界等品牌通过差异化配置与服务体系建设，逐步站稳中高端市场。\n传统豪华品牌则通过终端优惠与产品更新应对挑战。', '行业', 2130, now() - interval '13 days'),
('15万落地买什么车？轿车SUV各推荐两款', 'hou_article_08.svg', E'15万落地预算可以选择的空间较大。轿车方面，日产轩逸省油舒适，丰田凯美瑞终端优惠后性价比提升。\nSUV方面，长安CS75 PLUS动力配置均衡，比亚迪宋PLUS DM-i用车成本低。\n建议优先明确通勤距离与家庭人数，再决定车型类别。', '导购', 3560, now() - interval '12 days'),
('深度体验小鹏G6：800V快充到底有多快', 'hou_article_09.svg', E'在支持的快充桩上，小鹏G6补能速度优势明显，短时间即可获得可观的续航里程。\n800V高压平台同时带来更低的能耗表现，城市通勤电耗控制出色。\n不过快充体验仍依赖桩端能力，用户需结合实际补能环境评估。', '评测', 2980, now() - interval '11 days'),
('汽车保养避坑：这些项目不必每次都做', 'hou_article_10.svg', E'常规保养中，机油机滤需要按周期更换，而发动机清洗、油路清洗等项目并非每次必做。\n建议车主参考保养手册，结合行驶里程与实际车况决定。\n保留保养记录有助于二手车残值评估，也能避免过度消费。', '用车', 1650, now() - interval '10 days'),
('问界M7交付量创新高，鸿蒙座舱受关注', 'hou_article_11.svg', E'问界M7近期交付量持续攀升，鸿蒙座舱的流畅体验成为用户关注重点。\n增程动力方案兼顾城市纯电通勤与长途出行，缓解补能焦虑。\n随着渠道与服务网络完善，其家庭用户占比进一步提升。', '新车', 3210, now() - interval '9 days'),
('价格战延续，车企如何平衡销量与利润', 'hou_article_12.svg', E'今年以来汽车市场价格竞争持续，部分车型终端优惠幅度加大。\n短期看价格策略有助于提升销量，但长期需要依靠产品力与成本控制。\n业内认为，供应链效率与规模化能力将成为关键。', '行业', 1870, now() - interval '8 days'),
('MPV选购指南：家用与商务需求如何兼顾', 'hou_article_13.svg', E'MPV选购需重点考虑第二排舒适性、第三排进出便利性与后备厢空间。\n别克GL8适合商务接待，丰田赛那混动油耗低，五菱凯捷则以亲民价格满足多人出行。\n建议根据使用场景权衡尺寸与油耗。', '导购', 2260, now() - interval '7 days'),
('试驾宝马3系：操控依旧是核心优势', 'hou_article_14.svg', E'宝马3系在底盘调校与转向手感上保持一贯水准，山路驾驶信心充足。\n动力总成匹配成熟，变速箱响应积极。\n不过在空间与配置层面，面对新势力车型的竞争压力正在加大。', '评测', 2450, now() - interval '6 days'),
('新能源汽车保险怎么买更划算', 'hou_article_15.svg', E'新能源车险保费受车型价格、维修成本与出险记录影响。\n建议优先配置交强险、第三者责任险与车损险，附加险按实际需求选择。\n保持良好驾驶记录，有助于次年保费优惠。', '用车', 1420, now() - interval '5 days'),
('奔驰C级终端优惠加大，豪华轿车竞争升温', 'hou_article_16.svg', E'近期奔驰C级在部分地区终端优惠幅度增加，入门价格进一步下探。\n新车在内饰豪华感与舒适性方面依旧具备优势。\n面对自主高端车型的冲击，传统豪华品牌正通过价格与配置调整应对。', '新车', 2080, now() - interval '4 days'),
('智能驾驶进入普及期，安全仍是底线', 'hou_article_17.svg', E'随着智能驾驶辅助功能下放，越来越多主流车型开始标配相关能力。\n业内强调，辅助驾驶并不等同于自动驾驶，驾驶员仍需保持注意力。\n法规与责任界定的完善，将是行业健康发展的关键。', '行业', 1740, now() - interval '3 days'),
('首购家庭用户选车清单：预算与需求怎么排', 'hou_article_18.svg', E'首次购车建议先确定总预算，再考虑保险、保养与停车等长期成本。\n空间、油耗、安全配置应优先于外观与屏幕数量。\n试驾时重点关注视野、座椅舒适性与低速行驶质感。', '导购', 2630, now() - interval '2 days'),
('蔚来ES6长途体验：换电网络真实便利性', 'hou_article_19.svg', E'在换电站覆盖较好的区域，蔚来ES6补能效率接近加油体验。\n长途行驶中，提前规划换电站位置十分重要。\n车辆静谧性与底盘舒适性表现良好，适合家庭长途出行。', '评测', 1920, now() - interval '1 day'),
('轮胎多久换一次？判断标准不止看花纹', 'hou_article_20.svg', E'轮胎更换需综合考虑花纹深度、老化裂纹与使用年限。一般建议使用不超过5年。\n胎压异常会加速磨损并影响能耗，应定期检查。\n长途出行前检查备胎与补胎工具，能有效降低风险。', '用车', 1180, now() - interval '10 hours');

-- 用户档案 20 条（模拟数据）
insert into public.hou_profiles (hou_id, hou_nickname, hou_phone, hou_role, hou_status, hou_created_at) values
(gen_random_uuid(),'车主小林','13800000001','user','active',now() - interval '30 days'),
(gen_random_uuid(),'爱车一族','13800000002','user','active',now() - interval '29 days'),
(gen_random_uuid(),'周末自驾','13800000003','user','active',now() - interval '28 days'),
(gen_random_uuid(),'城市通勤者','13800000004','user','active',now() - interval '27 days'),
(gen_random_uuid(),'新能源观察','13800000005','user','active',now() - interval '26 days'),
(gen_random_uuid(),'老司机阿强','13800000006','user','active',now() - interval '25 days'),
(gen_random_uuid(),'奶爸选车','13800000007','user','active',now() - interval '24 days'),
(gen_random_uuid(),'性能控','13800000008','user','disabled',now() - interval '23 days'),
(gen_random_uuid(),'省油达人','13800000009','user','active',now() - interval '22 days'),
(gen_random_uuid(),'SUV爱好者','13800000010','user','active',now() - interval '21 days'),
(gen_random_uuid(),'预算十五万','13800000011','user','active',now() - interval '20 days'),
(gen_random_uuid(),'看车不买车','13800000012','user','active',now() - interval '19 days'),
(gen_random_uuid(),'充电桩用户','13800000013','user','active',now() - interval '18 days'),
(gen_random_uuid(),'长途自驾党','13800000014','user','active',now() - interval '17 days'),
(gen_random_uuid(),'新手小白','13800000015','user','active',now() - interval '16 days'),
(gen_random_uuid(),'二手车评估','13800000016','user','active',now() - interval '15 days'),
(gen_random_uuid(),'汽车摄影师','13800000017','user','active',now() - interval '14 days'),
(gen_random_uuid(),'改装玩家','13800000018','user','disabled',now() - interval '13 days'),
(gen_random_uuid(),'家用MPV','13800000019','user','active',now() - interval '12 days'),
(gen_random_uuid(),'摩友转车主','13800000020','user','active',now() - interval '11 days');

-- 聊天会话 20 条
insert into public.hou_chat_session (hou_user_id, hou_title, hou_created_at) values
(null,'20万左右适合家用的SUV',now() - interval '20 days'),
(null,'纯电和混动怎么选',now() - interval '19 days'),
(null,'新手第一辆车推荐',now() - interval '18 days'),
(null,'比亚迪汉EV值得买吗',now() - interval '17 days'),
(null,'7座MPV选购建议',now() - interval '16 days'),
(null,'15万落地轿车有哪些',now() - interval '15 days'),
(null,'特斯拉Model Y和小鹏G6对比',now() - interval '14 days'),
(null,'家用车油耗怎么降低',now() - interval '13 days'),
(null,'二手车保值率怎么看',now() - interval '12 days'),
(null,'30万预算豪华品牌推荐',now() - interval '11 days'),
(null,'增程车适合长途吗',now() - interval '10 days'),
(null,'城市通勤代步车推荐',now() - interval '9 days'),
(null,'汽车保养周期怎么定',now() - interval '8 days'),
(null,'冬季纯电续航衰减怎么办',now() - interval '7 days'),
(null,'家用SUV空间怎么比较',now() - interval '6 days'),
(null,'充电桩安装流程咨询',now() - interval '5 days'),
(null,'20万内智能驾驶车型',now() - interval '4 days'),
(null,'轿车和SUV舒适性对比',now() - interval '3 days'),
(null,'首次上高速注意事项',now() - interval '2 days'),
(null,'新能源车险怎么买',now() - interval '1 day');

-- 聊天消息 20 条
insert into public.hou_chat_message (hou_session_id, hou_role, hou_content, hou_created_at)
select hou_id, 'user', '我想买一辆' || hou_title || '，有什么建议？', hou_created_at + interval '1 minute'
from public.hou_chat_session order by hou_id limit 10;

insert into public.hou_chat_message (hou_session_id, hou_role, hou_content, hou_created_at)
select hou_id, 'assistant', '结合您的需求，建议优先考虑空间、用车成本与可靠性。可以到车型列表页按价格和类别筛选，再查看详情页的口碑与相似车型推荐，最后预约试驾对比。', hou_created_at + interval '2 minutes'
from public.hou_chat_session order by hou_id limit 10;
```

## 2026-12-07 创建管理员账号（migration: hou_create_admin_account）

```sql
create extension if not exists pgcrypto with schema extensions;

do $$
declare
  hou_admin_id uuid := gen_random_uuid();
begin
  if exists (select 1 from auth.users where email = 'admin@hou.com') then
    return;
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', hou_admin_id, 'authenticated', 'authenticated',
    'admin@hou.com', extensions.crypt('HouAdmin123', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"],"hou_role":"admin"}'::jsonb,
    '{"hou_nickname":"侯雅月管理员","hou_phone":"13800000000"}'::jsonb,
    now(), now(), '', '', '', ''
  );

  insert into auth.identities (user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    hou_admin_id, hou_admin_id::text,
    jsonb_build_object('sub', hou_admin_id::text, 'email', 'admin@hou.com', 'email_verified', true),
    'email', now(), now(), now()
  );

  update public.hou_profiles
  set hou_role = 'admin', hou_nickname = '侯雅月管理员', hou_phone = '13800000000'
  where hou_id = hou_admin_id;
end;
$$;
```

管理员账号：`admin@hou.com` / `HouAdmin123`（仅用于课程演示，生产环境请更换强密码）。

## 2026-12-07 阅读量自增函数（migration: hou_view_count_rpc）

```sql
create or replace function public.hou_car_view(p_id bigint)
returns void
language sql
security definer
set search_path = public
as $$
  update public.hou_car set hou_view_count = hou_view_count + 1 where hou_id = p_id;
$$;

create or replace function public.hou_article_view(p_id bigint)
returns void
language sql
security definer
set search_path = public
as $$
  update public.hou_article set hou_view_count = hou_view_count + 1 where hou_id = p_id;
$$;

grant execute on function public.hou_car_view(bigint) to anon, authenticated;
grant execute on function public.hou_article_view(bigint) to anon, authenticated;
```

## 2026-12-07 表权限授权（migration: hou_grant_privileges）

> 说明：通过 MCP 建表后 service_role / anon 默认没有表权限，需显式授权；RLS 仍负责行级过滤。

```sql
grant usage on schema public to anon, authenticated, service_role;

grant select on public.hou_car, public.hou_article to anon, authenticated, service_role;
grant select, insert, update, delete on public.hou_car, public.hou_article to authenticated, service_role;

grant select on public.hou_profiles to anon, service_role;
grant select, insert, update on public.hou_profiles to authenticated, service_role;

grant select, insert, update, delete on public.hou_chat_session, public.hou_chat_message to authenticated, service_role;

grant usage, select on all sequences in schema public to authenticated, service_role;

grant execute on function public.hou_stat_overview() to anon, authenticated, service_role;
grant execute on function public.hou_car_view(bigint) to anon, authenticated, service_role;
grant execute on function public.hou_article_view(bigint) to anon, authenticated, service_role;
grant execute on function public.hou_is_admin() to anon, authenticated, service_role;
```

## 2026-12-07 管理员更新用户状态策略（migration: hou_profiles_admin_update_policy）

```sql
create policy hou_profiles_update_admin on public.hou_profiles
  for update using (public.hou_is_admin()) with check (public.hou_is_admin());
```


## 2026-12-10 16:48:55 车型/资讯封面图更换为本地实拍图（图片已下载到 frontend/images/，来源 Wikimedia Commons 自由许可）
```sql
-- 车型表封面 svg -> jpg（20 行，与 images/hou_car_01..20.jpg 一一对应）
UPDATE hou_car SET hou_cover = REPLACE(hou_cover, '.svg', '.jpg');

-- 资讯表封面按文章主题映射到对应车型实拍图
UPDATE hou_article SET hou_cover = CASE hou_id
  WHEN 1 THEN 'hou_car_01.jpg'  -- 比亚迪汉EV
  WHEN 2 THEN 'hou_car_02.jpg'  -- 宋PLUS DM-i
  WHEN 3 THEN 'hou_car_06.jpg'  -- 本田CR-V
  WHEN 4 THEN 'hou_car_03.jpg'  -- 特斯拉Model Y
  WHEN 5 THEN 'hou_car_10.jpg'  -- 蔚来ES6
  WHEN 6 THEN 'hou_car_09.jpg'  -- 理想L7
  WHEN 7 THEN 'hou_car_12.jpg'  -- 问界M7
  WHEN 8 THEN 'hou_car_19.jpg'  -- 日产轩逸
  WHEN 9 THEN 'hou_car_11.jpg'  -- 小鹏G6
  WHEN 10 THEN 'hou_car_05.jpg' -- 丰田凯美瑞
  WHEN 11 THEN 'hou_car_12.jpg' -- 问界M7
  WHEN 12 THEN 'hou_car_13.jpg' -- 宝马3系
  WHEN 13 THEN 'hou_car_16.jpg' -- 别克GL8
  WHEN 14 THEN 'hou_car_13.jpg' -- 宝马3系
  WHEN 15 THEN 'hou_car_15.jpg' -- 奥迪A4L
  WHEN 16 THEN 'hou_car_14.jpg' -- 奔驰C级
  WHEN 17 THEN 'hou_car_11.jpg' -- 小鹏G6
  WHEN 18 THEN 'hou_car_17.jpg' -- 丰田赛那
  WHEN 19 THEN 'hou_car_10.jpg' -- 蔚来ES6
  WHEN 20 THEN 'hou_car_18.jpg' -- 五菱
END;
```

-- ============================================================
-- 2026-12-13 后台用户管理补齐「新增 / 编辑 / 删除」所需策略
-- 说明：原策略只允许用户读写自己的资料，管理员无法新增或改动他人资料，
--      因此补充管理员策略；新增时主键由数据库默认生成 uuid。
-- 执行位置：Supabase 控制台 → SQL Editor → 粘贴执行
-- ============================================================
alter table public.hou_profiles alter column hou_id set default gen_random_uuid();

drop policy if exists hou_profiles_admin_insert on public.hou_profiles;
create policy hou_profiles_admin_insert on public.hou_profiles
  for insert with check (public.hou_is_admin());

drop policy if exists hou_profiles_admin_update on public.hou_profiles;
create policy hou_profiles_admin_update on public.hou_profiles
  for update using (public.hou_is_admin()) with check (public.hou_is_admin());

drop policy if exists hou_profiles_admin_delete on public.hou_profiles;
create policy hou_profiles_admin_delete on public.hou_profiles
  for delete using (public.hou_is_admin());
-- ============================================================
-- 2026-12-13 补授权：hou_profiles 缺少 delete 表权限
-- 现象：管理员删除用户返回 HTTP 403；策略已建，但第 383 行 grants 只有 select/insert/update
-- 执行位置：Supabase 控制台 → SQL Editor → 粘贴执行
-- ============================================================
grant delete on public.hou_profiles to authenticated, service_role;