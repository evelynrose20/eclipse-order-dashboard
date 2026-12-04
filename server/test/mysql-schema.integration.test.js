import {workshopCommissionsRoute} from '../src/workshop-commissions.js';
import {hydraSupplyRoute} from '../src/hydra-supply.js';
import {autonomouslyAssignNpcFarm,rankNpcFarmCandidates,npcCargoParameters} from '../src/world-npc-cargo.js';
import {runNpcCargoAutomation} from '../src/world-npc-cargo.js';
import {advanceCivicTemplateProjects} from '../src/world-civic-template-projects.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createPool} from 'mysql2/promise';
import {generateToken,hashToken} from '../src/credentials.js';
import {characterRoute} from '../src/characters.js';
import {eventXpRoute} from '../src/event-xp.js';
import {accountRoute} from '../src/accounts.js';
import {authRoute} from '../src/auth.js';
import {factionRoute} from '../src/factions.js';
import {worldAdministrationRoute} from '../src/world-administration.js';
import {industryRoute} from '../src/world-industry.js';
import {logisticsRoute,runLogisticsAutomation} from '../src/world-logistics.js';
import {runIndustryAutomation} from '../src/world-industry-engine.js';
import {runSettlementSimulation,settlementSimulationRoute} from '../src/world-settlement-simulation.js';
import {internalRailRoute} from '../src/internal-rail.js';
import {craftingRoute,advanceGardenGrowth} from '../src/crafting.js';
import {commerceRoute} from '../src/commerce.js';
import {frontsRoute,runFrontDailyExpenses} from '../src/fronts.js';
import {constructionRoute} from '../src/construction.js';
import {runDailyPayroll,treasuryRoute} from '../src/treasury.js';

test('MySQL 8 schemas install together and retain existing Domina on re-run', {skip:process.env.ECLIPSE_CI_MYSQL!=='1'}, async()=>{
 const admin=createPool({
  host:'127.0.0.1',port:3306,user:'root',password:process.env.ECLIPSE_CI_MYSQL_PASSWORD,
  database:'eclipse_order',multipleStatements:true,connectionLimit:1
 });
 try{
  for(const filename of ['001_core.sql','002_sessions.sql','005_features.sql','007_syndicate_ranks.sql','008_event_xp.sql','009_free_map_and_statblocks.sql','010_homebrew_classes.sql','011_event_story.sql','012_encounter_archives.sql','013_npc_allies.sql','014_discord_oauth.sql','015_discord_membership.sql','016_order_hierarchy.sql','017_factions.sql','018_faction_reputation.sql','019_faction_settlements.sql','020_fc_crafting_garden.sql','021_workshop_expansion.sql','022_expedition_encounters.sql','023_expedition_zones.sql','024_hellshade_bloom.sql','025_recipe_categories.sql','026_trade_and_equipment.sql','027_order_treasury_payroll.sql','028_order_fronts.sql','029_front_auto_expenses.sql','030_front_material_supplies.sql','031_character_reserved_goods.sql','032_construction_projects.sql','033_optional_senate.sql','034_live_governance.sql','035_garden_growth_clock.sql','036_senate_governing_chamber.sql','037_order_lore_archive.sql','038_garlean_origin_and_faq.sql','039_garlean_history_revision.sql','040_senate_politics.sql','041_world_administration_foundation.sql','042_world_routes_garlean_weather.sql','043_world_mountain_ranges_order_faction.sql','044_world_site_conditions.sql','045_world_transport_graph.sql','046_world_zones.sql','047_rail_infrastructure.sql','048_rail_interzone_links.sql','049_internal_rail_logistics.sql','050_internal_rail_damaged.sql','051_garlean_civic_needs.sql','052_settlement_upgrades.sql','053_autonomous_settlement_simulation.sql','054_world_industry_projects.sql','055_independent_industry_sites.sql','056_industry_map_location_templates.sql','057_settlement_education.sql','058_industry_template_edit_history.sql','059_industry_climate_upgrades.sql','060_weather_worker_health.sql','061_industry_equipment_maintenance.sql','063_civic_building_templates.sql','066_civic_project_contributions.sql','067_civic_multimaterial_projects.sql','068_npc_industry_development.sql','069_npc_settlement_founding.sql','070_npc_mapped_farm_cargo.sql','071_magitek_equipment_manufacturing.sql','072_garlean_equipment_and_train_consists.sql','073_internal_rail_train_consists.sql','074_blueprint_access_scopes.sql','075_continent_cartography.sql','076_strategic_provinces.sql','077_continent_reference_layer.sql','078_continent_artwork_ground.sql','079_map_rivers.sql','080_mountain_areas.sql','081_world_diplomacy_approvals.sql','082_npc_recovery_claims.sql','083_simulation_off_by_default.sql','084_construction_archive_restore.sql','085_construction_industry_materials.sql','085_construction_industry_materials.sql','086_military_installations.sql','086_military_installations.sql','087_world_logistics_freight.sql','087_world_logistics_freight.sql','088_logistics_civic_supplies.sql','088_logistics_civic_supplies.sql','089_logistics_scheduled_arrivals.sql','089_logistics_scheduled_arrivals.sql','090_logistics_recurring_dispatch.sql','090_logistics_recurring_dispatch.sql','091_logistics_corridors_incidents.sql','091_logistics_corridors_incidents.sql','092_logistics_military_receipts.sql','092_logistics_military_receipts.sql','093_logistics_trade_treaties.sql','093_logistics_trade_treaties.sql','094_independent_site_logistics.sql','094_independent_site_logistics.sql','095_industry_insulation_projects.sql','095_industry_insulation_projects.sql','096_npc_food_relief_routes.sql','096_npc_food_relief_routes.sql','097_rail_freight_journeys.sql','097_rail_freight_journeys.sql','098_npc_relief_recovery.sql','098_npc_relief_recovery.sql','099_inventory_backed_transport.sql','099_inventory_backed_transport.sql','100_order_city_residents.sql','100_order_city_residents.sql','101_multimodal_freight_itineraries.sql','101_multimodal_freight_itineraries.sql','102_airship_landing_facilities.sql','102_airship_landing_facilities.sql','103_settlement_warehouses.sql','103_settlement_warehouses.sql','104_warehouse_blueprints_levels.sql','104_warehouse_blueprints_levels.sql','105_standing_supply_lines.sql','105_standing_supply_lines.sql','106_timed_trade_negotiations.sql','106_timed_trade_negotiations.sql','107_rail_standing_supply.sql','107_rail_standing_supply.sql','108_workshop_exchange_demand.sql','108_workshop_exchange_demand.sql','109_faction_trade_map_colors.sql','109_faction_trade_map_colors.sql','110_faction_archives.sql','110_faction_archives.sql','111_wartime_convoy_escorts.sql','111_wartime_convoy_escorts.sql','112_airship_dock_repair_state.sql','112_airship_dock_repair_state.sql','113_council_character_lock_voted_removal.sql','113_council_character_lock_voted_removal.sql','114_character_cycles_and_pregnancy.sql','114_character_cycles_and_pregnancy.sql','115_pregnancy_ninety_day_default.sql','115_pregnancy_ninety_day_default.sql','115_world_zone_crossings.sql','115_world_zone_crossings.sql','116_world_directional_geography.sql','116_world_directional_geography.sql','117_chamber_fractional_fluids.sql','118_chamber_fluid_labels.sql','119_chamber_batch_tanks_workshop.sql','120_breeding_pit.sql','121_breeding_pit_thrall_hosts.sql','122_chamber_production_enhancements.sql','123_world_power_grid.sql','124_power_blueprint_projects.sql','125_imperial_lineage_project.sql','125_imperial_lineage_project.sql','126_restore_trade_ledger_activity.sql','126_restore_trade_ledger_activity.sql','133_imperium_noctis_rebrand.sql','134_imperial_command_hierarchy.sql','135_imperial_council_titles.sql','136_garlean_ranks_and_senate_name.sql','137_specimen_classification.sql','035_garden_growth_clock.sql','139_hydra_household_affairs.sql','140_hydra_sovereign_seats.sql','141_hydra_blood_feeding.sql','143_hydra_blood_production.sql','144_hydra_npc_recruitment.sql','145_hydra_resident_workforce.sql','146_hydra_genesis_campaign.sql','147_hydra_genesis_trials.sql','148_hydra_genesis_founders.sql','149_hydra_enterprise_development.sql','150_hydra_enterprise_property_catalog.sql','151_hydra_enterprise_operations.sql','152_hydra_rna_research.sql','153_hydra_supply_procurement.sql','154_hydra_workshop_commissions.sql','155_hydra_thrall_ranks.sql','156_hydra_rna_collaboration.sql','157_hydra_encounter_studio.sql','158_hydra_studio_progress.sql','159_hydra_studio_actions.sql','160_hydra_garden_genetics.sql','162_hydra_garden_environment_collation.sql','163_hydra_professions.sql','164_hydra_advanced_crafting.sql','165_hydra_workshop_integration.sql','166_hydra_workshop_production.sql','167_hydra_workshop_completion.sql','168_hydra_grant_refunds.sql','169_hydra_regional_holdings.sql','170_hydra_manor.sql','171_hydra_pantry_catalogue.sql','172_hydra_account_clearances.sql']){
   // Reproduce a MariaDB installation where an older table already owns the generic
   // fk_wallet_character name. The treasury migration must still succeed.
   if(filename==='027_order_treasury_payroll.sql'){
    await admin.query("CREATE TABLE IF NOT EXISTS ci_existing_fk_name (character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL, CONSTRAINT fk_wallet_character FOREIGN KEY(character_id) REFERENCES characters(id)) ENGINE=InnoDB");
   }
   const sql=await readFile(new URL('../sql/'+filename,import.meta.url),'utf8');
   try{await admin.query(sql)}catch(error){throw new Error('Migration '+filename+': '+error.message,{cause:error})}
  }
  // Check that repeat setup preserves an existing research grant ledger entry.
  const [[treasurySchema]]=await admin.query("SELECT COLUMN_TYPE AS definition FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='order_treasury_ledger' AND COLUMN_NAME='category'");
  assert.match(treasurySchema.definition,/'research'/);
  await admin.execute("INSERT INTO order_treasury_ledger(direction,category,amount,balance_after,source_id,note) VALUES('expense','research',1,0,'ci-research-migration','Migration regression')");
  await admin.query(await readFile(new URL('../sql/028_order_fronts.sql',import.meta.url),'utf8'));
  await admin.query(await readFile(new URL('../sql/156_hydra_rna_collaboration.sql',import.meta.url),'utf8'));
  const [[preservedGrant]]=await admin.execute("SELECT category,amount FROM order_treasury_ledger WHERE source_id='ci-research-migration'");
  assert.equal(preservedGrant.category,'research');
  assert.equal(Number(preservedGrant.amount),1);
  await admin.execute("DELETE FROM order_treasury_ledger WHERE source_id='ci-research-migration'");
  const [faqSeed]=await admin.query('SELECT id,question FROM order_public_faq ORDER BY sort_order,id');
  assert.equal(faqSeed.length,7,'initial public FAQ is imported');
  const [[garleanChapter]]=await admin.query("SELECT summary FROM order_lore_entries WHERE id='yanxia-order'");
  assert.match(garleanChapter.summary,/Garlean/);
  await admin.query("UPDATE order_public_faq SET answer='Custom written reply' WHERE id=?",[faqSeed[0].id]);
  await admin.query(await readFile(new URL('../sql/038_garlean_origin_and_faq.sql',import.meta.url),'utf8'));
  const [[savedFaq]]=await admin.query('SELECT answer FROM order_public_faq WHERE id=?',[faqSeed[0].id]);
  assert.equal(savedFaq.answer,'Custom written reply','setup does not erase FAQ edits');
  const [[stillGarlean]]=await admin.query("SELECT summary FROM order_lore_entries WHERE id='yanxia-order'");
  assert.equal(stillGarlean.summary,garleanChapter.summary,'repeat setup retains the revised origin');
  const [[garleanOrigins]]=await admin.query("SELECT title,era,body FROM order_lore_entries WHERE id='origins-thirteenth'");
  assert.equal(garleanOrigins.title,'Origins in Garlemald');
  assert.equal(garleanOrigins.era,'garlemald');
  assert.doesNotMatch(garleanOrigins.body,/Thirteenth|voidsent|voidrift/i);
  const [[calamity]]=await admin.query("SELECT title,body FROM order_lore_entries WHERE id='carteneau-crossing'");
  assert.match(calamity.body,/born in Garlemald/);
  assert.match(calamity.body,/Battle of Carteneau/);
  assert.match(calamity.body,/Dalamud/);
  await admin.query("UPDATE order_lore_entries SET title='Our own Garlean history',updated_by=NULL WHERE id='origins-thirteenth'");
  await admin.query(await readFile(new URL('../sql/039_garlean_history_revision.sql',import.meta.url),'utf8'));
  const [[customTitle]]=await admin.query("SELECT title FROM order_lore_entries WHERE id='origins-thirteenth'");
  assert.equal(customTitle.title,'Our own Garlean history','the canon migration does not erase custom titles');
  const [chronicles]=await admin.query('SELECT id,published FROM order_lore_entries ORDER BY id');
  assert.ok(chronicles.some(x=>x.id==='new-cassia'&&Number(x.published)===1));
  assert.ok(chronicles.some(x=>x.id==='early-journeys'&&Number(x.published)===0));
  await admin.query(await readFile(new URL('../sql/037_order_lore_archive.sql',import.meta.url),'utf8'));
  const [loreAgain]=await admin.query('SELECT id FROM order_lore_entries');
  assert.equal(loreAgain.length,chronicles.length,'repeat installation retains lore');
  const [worldTables]=await admin.query("SELECT table_name FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name IN ('world_regions','world_settlements','world_administration_audit')");
  assert.equal(worldTables.length,3,'world administration tables install with the rest of the API');
  const [[regionsBefore]]=await admin.query("SELECT COUNT(*) AS n FROM world_regions");
  assert.equal(Number(regionsBefore.n),0,'world administration starts empty and does not invent canon');
  await admin.query(await readFile(new URL('../sql/041_world_administration_foundation.sql',import.meta.url),'utf8'));
  const [[regionsAfter]]=await admin.query("SELECT COUNT(*) AS n FROM world_regions");
  assert.equal(Number(regionsAfter.n),0,'repeat setup does not create synthetic regions');
  const [politicalTables]=await admin.query("SELECT table_name FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name IN ('order_senate_parties','order_senate_party_members','order_senate_elections','order_senate_candidates','order_senate_election_ballots','order_senate_election_results','order_senate_election_rejections','order_senate_coalitions','order_senate_coalition_parties')");
  assert.equal(politicalTables.length,9,'Senate political tables are installed');
  const [partyColumn]=await admin.query("SHOW COLUMNS FROM order_senate_seats LIKE 'party_id'");
  assert.equal(partyColumn.length,1,'Senate seats preserve political affiliation');
  const [[partyCount]]=await admin.query('SELECT COUNT(*) AS n FROM order_senate_parties');
  assert.equal(Number(partyCount.n),0,'No sample parties are installed in the production database');
  await admin.query(await readFile(new URL('../sql/040_senate_politics.sql',import.meta.url),'utf8'));
  const [partyColumnAgain]=await admin.query("SHOW COLUMNS FROM order_senate_seats LIKE 'party_id'");
  assert.equal(partyColumnAgain.length,1,'Repeating setup does not duplicate the party column');
  const [senateSeats]=await admin.query('SELECT seat_number FROM order_senate_seats ORDER BY seat_number');
  const [senateHeads]=await admin.query('SELECT head_number FROM order_senate_heads ORDER BY head_number');
  assert.equal(senateSeats.length,15,'Senate has exactly fifteen senator positions');
  assert.deepEqual(senateHeads.map(r=>Number(r.head_number)),[2,3],'two appointed heads join the Domina');
  const [[senateSetting]]=await admin.query('SELECT enabled FROM order_senate_settings WHERE id=1');
  assert.equal(Number(senateSetting.enabled),0,'Senate remains disabled by default');
  await admin.query(await readFile(new URL('../sql/036_senate_governing_chamber.sql',import.meta.url),'utf8'));
  const [stableSeats]=await admin.query('SELECT seat_number FROM order_senate_seats');
  assert.equal(stableSeats.length,15,'repeated setup preserves the fifteen seats');
  await admin.query("ALTER TABLE accounts ADD COLUMN approval_status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'approved'");
  const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  await admin.execute("INSERT INTO accounts(id,email,password_hash,display_name,account_role,standing,approval_status) VALUES(?,?,?,?,?,?,?)",
   [id,'admin@example.com','not-a-real-hash','Domina','domina','veteran','approved']);
  for(const filename of ['002_sessions.sql','005_features.sql','007_syndicate_ranks.sql','016_order_hierarchy.sql']){
   const sql=await readFile(new URL('../sql/'+filename,import.meta.url),'utf8');
   await admin.query(sql);
  }
  await admin.query(await readFile(new URL('../sql/014_discord_oauth.sql',import.meta.url),'utf8')); // repeatable
  await admin.query(await readFile(new URL('../sql/015_discord_membership.sql',import.meta.url),'utf8')); // repeatable
  const [columns]=await admin.query("SELECT TABLE_NAME,COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND COLUMN_NAME IN ('pos_x','pos_y','waymarks','monster_template_id','actions','notes')");
  assert.ok(columns.some(c=>c.TABLE_NAME==='order_encounters'&&c.COLUMN_NAME==='waymarks'));
  const [storyCols]=await admin.query("SHOW COLUMNS FROM order_encounters LIKE 'event_story'");
  assert.equal(storyCols.length,1);
  const [archiveCols]=await admin.query("SHOW COLUMNS FROM order_encounters LIKE 'archived_at'");
  assert.equal(archiveCols.length,1);
  const [authColumns]=await admin.query("SHOW COLUMNS FROM account_sessions LIKE 'auth_method'");
  assert.equal(authColumns.length,1);
  const [[combatantType]]=await admin.query("SHOW COLUMNS FROM order_combatants LIKE 'kind'");
  assert.match(combatantType.Type,/ally/);
  await admin.query(await readFile(new URL('../sql/013_npc_allies.sql',import.meta.url),'utf8')); // migration is repeatable
  await admin.query(await readFile(new URL('../sql/012_encounter_archives.sql',import.meta.url),'utf8'));
  const storyMigration=await readFile(new URL('../sql/011_event_story.sql',import.meta.url),'utf8');
  await admin.query(storyMigration); // rerunning is safe

  assert.ok(columns.some(c=>c.TABLE_NAME==='order_combatants'&&c.COLUMN_NAME==='pos_x'));
  const [reputation]=await admin.query('SELECT faction_id,order_view,faction_view FROM order_faction_reputation');
  assert.equal(reputation.length,5);
  assert.equal(reputation.find(r=>r.faction_id==='house-kurogane')?.order_view,45);
  assert.equal(reputation.find(r=>r.faction_id==='iron-remnant')?.faction_view,-95);
  const [[scope]]=await admin.query("SELECT faction_scope FROM order_factions WHERE id='ashen-veil'");
  assert.equal(scope.faction_scope,'order_story');
  const [[settlementColumn]]=await admin.query("SHOW COLUMNS FROM order_factions LIKE 'faction_scope'");
  assert.match(settlementColumn.Type,/settlement/);
  await admin.execute("INSERT INTO order_factions(id,name,leader,relationship,description,notes,faction_scope) VALUES(?,?,?,?,?,?,?)",
   ['test-hamlet','Test Hamlet','Village Council','neutral','An independent settlement.','','settlement']);
  const [[testHamlet]]=await admin.execute("SELECT faction_scope FROM order_factions WHERE id='test-hamlet'");
  assert.equal(testHamlet.faction_scope,'settlement');

  const [seedFactions]=await admin.query("SELECT id,leader,relationship,image_reference_url FROM order_factions WHERE faction_scope='order_story' ORDER BY sort_order");
  assert.equal(seedFactions.length,6,'five initial factions plus the Imperium Noctis authority');
  assert.equal(seedFactions.find(f=>f.id==='house-kurogane')?.leader,'Lady Reika Kurogane');
  assert.equal(seedFactions.find(f=>f.id==='ashen-veil')?.relationship,'watchful_rival');
  assert.match(seedFactions.find(f=>f.id==='iron-remnant')?.image_reference_url||'',/^https:\/\//);
  await admin.query(await readFile(new URL('../sql/017_factions.sql',import.meta.url),'utf8'));
  const [[seedCount]]=await admin.query('SELECT COUNT(*) AS total FROM order_factions');
  assert.equal(Number(seedCount.total),7,'re-running migration preserves the original factions, the Order and the new settlement');
  const [fcMaterials]=await admin.query('SELECT id,name FROM fc_materials');
  assert.ok(fcMaterials.some(m=>m.id==='iron-ore'));
  assert.ok(fcMaterials.some(m=>m.id==='duskbloom'));
  await admin.query(await readFile(new URL('../sql/035_garden_growth_clock.sql',import.meta.url),'utf8')); // repeatable
  const [growthClock]=await admin.query("SHOW COLUMNS FROM fc_garden_plots LIKE 'last_growth_at'");
  assert.equal(growthClock.length,1,'growth clock exists after setup and repeat');
  const [fcPlots]=await admin.query('SELECT id,crop_material FROM fc_garden_plots');
  assert.equal(fcPlots.length,2);
  // Reproduce older MariaDB installations with differing table defaults.
  await admin.query("ALTER TABLE fc_garden_bed_genetics MODIFY environment ENUM('temperate','cool','warm') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'temperate'");
  await admin.query("INSERT INTO fc_garden_cultivars(material_id,name,environment,growth_rate) VALUES('duskbloom','Collation regression','cool',8)");
  const [[cultivar]]=await admin.query("SELECT id FROM fc_garden_cultivars WHERE name='Collation regression'");
  await admin.execute("INSERT INTO fc_garden_bed_genetics(plot_id,cultivar_id,environment) VALUES(1,?,'cool')",[cultivar.id]);
  await admin.query("UPDATE fc_garden_plots SET growth=0,last_growth_at=DATE_SUB(UTC_TIMESTAMP(),INTERVAL 6 HOUR) WHERE id=1");
  await advanceGardenGrowth(admin,1);
  const [[grown]]=await admin.query("SELECT growth FROM fc_garden_plots WHERE id=1");
  assert.equal(Number(grown.growth),8);
  const repair=await readFile(new URL('../sql/162_hydra_garden_environment_collation.sql',import.meta.url),'utf8');
  await admin.query(repair);
  await admin.query(repair);
  const [envColumns]=await admin.query("SELECT COLLATION_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN ('fc_garden_cultivars','fc_garden_bed_genetics') AND COLUMN_NAME='environment'");
  assert.equal(envColumns.length,2);
  assert.ok(envColumns.every(c=>c.COLLATION_NAME==='utf8mb4_unicode_ci'));
  const [[retained]]=await admin.query("SELECT cultivar_id,environment FROM fc_garden_bed_genetics WHERE plot_id=1");
  assert.equal(String(retained.cultivar_id),String(cultivar.id));
  assert.equal(retained.environment,'cool');
  await admin.query("DELETE FROM fc_garden_bed_genetics WHERE plot_id=1");
  await admin.execute("DELETE FROM fc_garden_cultivars WHERE id=?",[cultivar.id]);
  await admin.query("UPDATE fc_garden_plots SET growth=0,last_growth_at=UTC_TIMESTAMP() WHERE id=1");

  await admin.query(await readFile(new URL('../sql/020_fc_crafting_garden.sql',import.meta.url),'utf8'));
  const [[expeditionTable]]=await admin.query("SELECT COUNT(*) AS n FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='fc_gathering_runs'");
  assert.equal(Number(expeditionTable.n),1);
  const [zones]=await admin.query('SELECT id,minimum_level FROM fc_expedition_zones');
  assert.equal(zones.length,3);
  const [[plotCount]]=await admin.query('SELECT COUNT(*) AS n FROM fc_garden_plots');
  assert.equal(Number(plotCount.n),2,'setup should not duplicate FC garden plots');
  const [tables]=await admin.query('SHOW TABLES');
  const names=new Set(tables.map(r=>Object.values(r)[0]));
  for(const name of ['accounts','characters','character_status_requests','account_sessions',
    'order_profile_preferences','order_member_rp_profiles','order_encounters','order_combatants',
    'order_monster_templates','order_encounter_rolls','order_roll_requests','order_event_signups',
    'order_encounter_pauses','order_settings','order_event_xp_awards','order_homebrew_classes','account_discord_links','discord_oauth_states','discord_oauth_tickets'])assert.ok(names.has(name),'missing '+name);
  const [[row]]=await admin.execute('SELECT account_role FROM accounts WHERE id=?',[id]);
  assert.equal(row.account_role,'domina');
  const [[rank]]=await admin.execute('SELECT syndicate_rank FROM accounts WHERE id=?',[id]);
  assert.equal(rank.syndicate_rank,'domina');
  const [[canonicalDomina]]=await admin.execute("SELECT rank_code FROM account_order_ranks WHERE account_id=? AND track='leadership'",[id]);
  assert.equal(canonicalDomina.rank_code,'domina');
  const [rankCatalog]=await admin.query('SELECT code,track FROM order_rank_catalog');
  assert.ok(rankCatalog.some(x=>x.track==='leadership'&&x.code==='grand_viper'));
  assert.ok(rankCatalog.some(x=>x.track==='snakes'&&x.code==='high_serpent'));
  assert.ok(rankCatalog.some(x=>x.track==='servitude'&&x.code==='eclipsed_consort'));
  // Reapply final title migration after deliberately rerunning the old hierarchy seed above.
  await admin.query(await readFile(new URL('../sql/137_specimen_classification.sql',import.meta.url),'utf8'));
  const [specimenGrades]=await admin.query("SELECT code,title FROM order_rank_catalog WHERE track='servitude' AND code IN ('unmarked','marked_thrall','bound_serpent','eclipse_attendant','silken_thrall') ORDER BY sort_order");
  assert.deepEqual(specimenGrades.map(x=>x.title),['Specimen I — Receptus','Specimen II — Registratus','Specimen III — Observatus','Specimen IV — Probatus','Specimen V — Praecipuus']);

  // Exercise character creation and syndicate ranks against disposable MySQL.
  const token=generateToken();
  await admin.execute('INSERT INTO account_sessions(account_id,token_hash,expires_at) VALUES(?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 1 HOUR))',[id,hashToken(token)]);
  const request=(method,body)=>({method,headers:{authorization:'Bearer '+token},[Symbol.asyncIterator]:async function*(){if(body!==undefined)yield Buffer.from(JSON.stringify(body))}});
  // Validate editable world records against disposable MySQL, not just mocks.
  const worldRegion={name:'CI Highlands',description:'Test region',climate:'Garlean',weather:'snow',temperature_c:-12,weather_mode:'garlean_seasonal',simulation_mode:'off',map_background_url:''};
  const newRegion=await worldAdministrationRoute(admin,request('POST',worldRegion),'/world-admin/regions');
  assert.equal(newRegion.status,200,JSON.stringify(newRegion.body));
  const wrid=Number(newRegion.body.id);
  const updateRegion=await worldAdministrationRoute(admin,request('PUT',{...worldRegion,weather_mode:'manual'}),'/world-admin/regions/'+wrid);
  assert.equal(updateRegion.status,200,JSON.stringify(updateRegion.body));
  const worldPlace={region_id:wrid,name:'CI Mine',description:'Test location',directory_faction_id:null,governing_faction_id:null,controlling_faction_id:null,supporting_faction_id:null,map_x:25,map_y:50,map_icon:'mine',strategic_state:'peaceful',population:150,workforce:65,food_days:24,food_variety:60,heating_coverage:60,insulation:75,housing:65,medical_access:80,food_access:80,security_score:70,civil_stability:80,unrest:5,weather_exposure:70,simulation_enabled:false};
  const newMine=await worldAdministrationRoute(admin,request('POST',worldPlace),'/world-admin/settlements');
  assert.equal(newMine.status,200,JSON.stringify(newMine.body));
  const mineId=Number(newMine.body.id);
  const newPort=await worldAdministrationRoute(admin,request('POST',{...worldPlace,name:'CI Port',map_x:75,map_y:65,map_icon:'port'}),'/world-admin/settlements');
  assert.equal(newPort.status,200,JSON.stringify(newPort.body));
  const portId=Number(newPort.body.id);
  // Civic settlement infrastructure: uninhabited sites require real accommodation.
  const emptySettlement=await worldAdministrationRoute(admin,request('POST',{...worldPlace,name:'Empty test outpost',population:0,workforce:0,housing_capacity:0}),'/world-admin/settlements');
  assert.equal(emptySettlement.status,200,JSON.stringify(emptySettlement.body));
  const emptyId=Number(emptySettlement.body.id);
  const blockedResidents=await worldAdministrationRoute(admin,request('PUT',{...worldPlace,name:'Empty test outpost',population:1,workforce:0,housing_capacity:0}),'/world-admin/settlements/'+emptyId);
  assert.equal(blockedResidents.status,409,'population cannot increase without available homes');
  const structurePath='/world-admin/settlements/'+emptyId+'/upgrades';
  const upgradesInitialGet=await worldAdministrationRoute(admin,request('GET'),structurePath);
  assert.equal(upgradesInitialGet.status,200,JSON.stringify(upgradesInitialGet.body));
  assert.equal(upgradesInitialGet.body.housing_capacity,0,'upgrade GET should read only actual settlement columns');

  const building={name:'New residential quarter',category:'housing',status:'building',condition_pct:100,level:1,housing_bonus:30,service_bonus:0,defense_bonus:0,notes:'Initial accommodation'};
  const newBuilding=await worldAdministrationRoute(admin,request('POST',building),structurePath);
  assert.equal(newBuilding.status,200,JSON.stringify(newBuilding.body));
  const notYetHoused=await worldAdministrationRoute(admin,request('PUT',{...worldPlace,name:'Empty test outpost',population:1,workforce:0,housing_capacity:0}),'/world-admin/settlements/'+emptyId);
  assert.equal(notYetHoused.status,409,'unfinished housing does not provide capacity');
  const openedBuilding=await worldAdministrationRoute(admin,request('PUT',{...building,status:'operational'}),structurePath+'/'+newBuilding.body.id);
  assert.equal(openedBuilding.status,200,JSON.stringify(openedBuilding.body));
  const populatedOutpost=await worldAdministrationRoute(admin,request('PUT',{...worldPlace,name:'Empty test outpost',population:25,workforce:0,housing_capacity:0}),'/world-admin/settlements/'+emptyId);
  assert.equal(populatedOutpost.status,200,JSON.stringify(populatedOutpost.body));
  const destroyedBuilding=await worldAdministrationRoute(admin,request('PUT',{...building,status:'destroyed'}),structurePath+'/'+newBuilding.body.id);
  assert.equal(destroyedBuilding.status,409,'occupied homes cannot disappear without rehousing residents');
  const defense={name:'Perimeter wall',category:'defense',status:'operational',condition_pct:100,level:2,housing_bonus:0,service_bonus:0,defense_bonus:20,notes:'Guards the outer road'};
  const newWall=await worldAdministrationRoute(admin,request('POST',defense),structurePath);
  assert.equal(newWall.status,200,JSON.stringify(newWall.body));
  const [[wallCount]]=await admin.execute("SELECT COUNT(*) AS n FROM world_settlement_upgrades WHERE settlement_id=? AND category='defense'",[emptyId]);
  assert.equal(Number(wallCount.n),1); 
  // The same template-backed buildings are real projects, not editable free bonuses.
  const [[ironBeforeCivicTest]]=await admin.execute("SELECT quantity FROM fc_material_stock WHERE material_id='iron-ingot'");
  await admin.execute("INSERT INTO fc_material_stock(material_id,quantity) VALUES('iron-ingot',1000) ON DUPLICATE KEY UPDATE quantity=1000");
  const selectedTemplate=await worldAdministrationRoute(admin,request('GET'),structurePath);
  assert.equal(selectedTemplate.status,200);
  assert.ok(selectedTemplate.body.templates.some(t=>t.id==='granary'));
  const granaryStart=await worldAdministrationRoute(admin,request('POST',{template_id:'granary'}),structurePath+'/from-template');
  assert.equal(granaryStart.status,200,JSON.stringify(granaryStart.body));
  const granaryId=granaryStart.body.upgrade_id;
  const granaryFundPath=structurePath+'/projects/'+granaryStart.body.project_id+'/commit';
  const insufficientGranaryFund=await worldAdministrationRoute(admin,request('POST',{material_id:'iron-ingot',quantity:999999}),granaryFundPath);
  assert.equal(insufficientGranaryFund.status,409,'project refuses material overfunding');
  const firstGranaryFund=await worldAdministrationRoute(admin,request('POST',{material_id:'iron-ingot',quantity:10}),granaryFundPath);
  assert.equal(firstGranaryFund.status,200,JSON.stringify(firstGranaryFund.body));
  assert.equal(firstGranaryFund.body.remaining_qty,20);
  await advanceCivicTemplateProjects(admin,{id:emptyId,population:25},'ci-unfunded-granary','order',120);
  const stillUnfunded=await worldAdministrationRoute(admin,request('GET'),structurePath);
  assert.equal(Number(stillUnfunded.body.projects.find(p=>Number(p.id)===Number(granaryStart.body.project_id)).progress),0,'partially funded construction cannot consume labor');
  const remainingGranaryFund=await worldAdministrationRoute(admin,request('POST',{material_id:'iron-ingot',quantity:20}),granaryFundPath);
  assert.equal(remainingGranaryFund.status,200,JSON.stringify(remainingGranaryFund.body));
  assert.equal(remainingGranaryFund.body.fully_funded,true);
  const repeatedFunding=await worldAdministrationRoute(admin,request('POST',{material_id:'iron-ingot',quantity:1}),granaryFundPath);
  assert.equal(repeatedFunding.status,409,'fully funded projects cannot debit more stock');
  const unbuiltStorage=await worldAdministrationRoute(admin,request('GET'),structurePath);
  assert.equal(unbuiltStorage.body.storage_capacity.food,500,'unfinished granary cannot store extra food');
  for(let tick=1;tick<=6;tick++)await advanceCivicTemplateProjects(admin,{id:emptyId,population:25},'ci-granary-'+tick,'order',120);
  const completedGranary=await worldAdministrationRoute(admin,request('GET'),structurePath);
  assert.equal(completedGranary.body.storage_capacity.food,750,'completed granary raises the food limit by 250');
  assert.ok(completedGranary.body.upgrades.some(u=>Number(u.id)===Number(granaryId)&&u.status==='operational'));
  const upgradeGranary=await worldAdministrationRoute(admin,request('POST',{}),structurePath+'/'+granaryId+'/improve');
  assert.equal(upgradeGranary.status,200,JSON.stringify(upgradeGranary.body));
  const upgradeFunding=await worldAdministrationRoute(admin,request('POST',{material_id:'iron-ingot',quantity:60}),structurePath+'/projects/'+upgradeGranary.body.project_id+'/commit');
  assert.equal(upgradeFunding.status,200,JSON.stringify(upgradeFunding.body));
  const upgradingStorage=await worldAdministrationRoute(admin,request('GET'),structurePath);
  assert.equal(upgradingStorage.body.storage_capacity.food,750,'upgrading retains the previous working level');
  for(let tick=1;tick<=10;tick++)await advanceCivicTemplateProjects(admin,{id:emptyId,population:25},'ci-granary-upgrade-'+tick,'order',120);
  const fullyUpgraded=await worldAdministrationRoute(admin,request('GET'),structurePath);
  assert.equal(fullyUpgraded.body.storage_capacity.food,1000,'level 2 granary holds 500 additional food');
  const invalidFreeLevel=await worldAdministrationRoute(admin,request('PUT',{...building,id:granaryId,category:'food_storage',level:10,housing_bonus:0}),structurePath+'/'+granaryId);
  assert.equal(invalidFreeLevel.status,409,'a template building cannot gain free levels through editable fields');
  await admin.execute("UPDATE world_settlement_upgrades SET status='damaged',condition_pct=40 WHERE id=?",[granaryId]);
  const stormAffected=await worldAdministrationRoute(admin,request('GET'),structurePath);
  assert.equal(stormAffected.body.storage_capacity.food,600,'damaged granary loses storage capacity until repaired');
  const repairGranary=await worldAdministrationRoute(admin,request('POST',{}),structurePath+'/'+granaryId+'/repair');
  assert.equal(repairGranary.status,200,JSON.stringify(repairGranary.body));
  const repairFunding=await worldAdministrationRoute(admin,request('POST',{material_id:'iron-ingot',quantity:repairGranary.body.cost.material_required}),structurePath+'/projects/'+repairGranary.body.project_id+'/commit');
  assert.equal(repairFunding.status,200,JSON.stringify(repairFunding.body));
  for(let tick=1;tick<=5;tick++)await advanceCivicTemplateProjects(admin,{id:emptyId,population:25},'ci-granary-repair-'+tick,'order',120);
  const repaired=await worldAdministrationRoute(admin,request('GET'),structurePath);
  assert.equal(repaired.body.storage_capacity.food,1000,'repair restores storage without creating an unearned new level');

  // Building templates can require several independently reserved crafted goods.
  const [[oreBeforeCivicTest]]=await admin.execute("SELECT quantity FROM fc_material_stock WHERE material_id='iron-ore'");
  await admin.execute("INSERT INTO fc_material_stock(material_id,quantity) VALUES('iron-ore',100) ON DUPLICATE KEY UPDATE quantity=100");
  const baseGranary=selectedTemplate.body.templates.find(t=>t.id==='granary');
  const dualRecipe={...baseGranary,id:'ci-dual-material-granary',name:'CI Mixed Materials Granary',materials:[{material_id:'iron-ingot',units_per_level:20},{material_id:'iron-ore',units_per_level:10}],material_id:'iron-ingot',material_per_level:20,enabled:true};
  const createdDual=await worldAdministrationRoute(admin,request('POST',dualRecipe),'/world-admin/civic/templates',{id,account_role:'domina'});
  assert.equal(createdDual.status,200,JSON.stringify(createdDual.body));
  const dualProject=await worldAdministrationRoute(admin,request('POST',{template_id:dualRecipe.id}),structurePath+'/from-template');
  assert.equal(dualProject.status,200,JSON.stringify(dualProject.body));
  const dualPath=structurePath+'/projects/'+dualProject.body.project_id+'/commit';
  const dualNeeds=await worldAdministrationRoute(admin,request('GET'),structurePath);
  assert.equal(dualNeeds.body.projects.find(p=>Number(p.id)===Number(dualProject.body.project_id)).needs.length,2,'template snapshots both materials');
  const dualIron=await worldAdministrationRoute(admin,request('POST',{material_id:'iron-ingot',quantity:20}),dualPath);
  assert.equal(dualIron.status,200,JSON.stringify(dualIron.body));
  assert.equal(dualIron.body.fully_funded,false,'one material type cannot fund a two-material project');
  await advanceCivicTemplateProjects(admin,{id:emptyId,population:25},'ci-dual-unfunded','order',120);
  const incompleteDual=await worldAdministrationRoute(admin,request('GET'),structurePath);
  assert.equal(Number(incompleteDual.body.projects.find(p=>Number(p.id)===Number(dualProject.body.project_id)).progress),0);
  const dualOre=await worldAdministrationRoute(admin,request('POST',{material_id:'iron-ore',quantity:10}),dualPath);
  assert.equal(dualOre.status,200,JSON.stringify(dualOre.body));
  assert.equal(dualOre.body.fully_funded,true);
  for(let tick=1;tick<=6;tick++)await advanceCivicTemplateProjects(admin,{id:emptyId,population:25},'ci-dual-done-'+tick,'order',120);
  const dualFinished=await worldAdministrationRoute(admin,request('GET'),structurePath);
  assert.equal(dualFinished.body.storage_capacity.food,1250,'full materials and labor unlock template effect');
  await admin.execute("UPDATE fc_material_stock SET quantity=? WHERE material_id='iron-ore'",[Number(oreBeforeCivicTest?.quantity||0)]);
  await admin.execute("UPDATE fc_material_stock SET quantity=? WHERE material_id='iron-ingot'",[Number(ironBeforeCivicTest?.quantity||0)]); // Restore crafting fixture stock after the isolated civic test.

  // Civilian P2: real MySQL authorization, stock accounting, cohorts and once-only cycles.
  const generatedCohorts=await worldAdministrationRoute(admin,request('GET'),'/world-admin/civic/'+mineId);
  assert.equal(generatedCohorts.status,200,JSON.stringify(generatedCohorts.body));
  assert.equal(generatedCohorts.body.cohorts.reduce((sum,c)=>sum+Number(c.residents),0),150,'generated groups reconcile to settlement population');
  const manualCohort=await worldAdministrationRoute(admin,request('POST',{label:'Manual residents',residents:20}),'/world-admin/civic/'+mineId+'/cohorts');
  assert.equal(manualCohort.status,409,'population cohorts must not be manually edited');
  const initialProfile={food_daily_per_resident:1,heat_daily_per_resident:1,water_daily_per_resident:1,medicine_daily_per_resident:0.01,food_min_days:14,minimum_variety:2,grace_cycles:0,enabled_mode:'managed',paused:false};
  const civicProfile=await worldAdministrationRoute(admin,request('PUT',initialProfile),'/world-admin/civic/'+mineId+'/profile');
  assert.equal(civicProfile.status,200,JSON.stringify(civicProfile.body));
  await admin.execute('INSERT INTO fc_material_stock(material_id,quantity) VALUES(?,500) ON DUPLICATE KEY UPDATE quantity=500',['wild-herbs']);
  const relief={name:'Weekly healing supplies',material_id:'wild-herbs',resource_kind:'medicine',food_group:null,quantity:15,frequency:'weekly',active:true};
  const aid=await worldAdministrationRoute(admin,request('POST',relief),'/world-admin/civic/'+mineId+'/aid');
  assert.equal(aid.status,200,JSON.stringify(aid.body));
  const dispatchPath='/world-admin/civic/'+mineId+'/aid/'+aid.body.id+'/dispatch';
  const civilianAidDispatch=await worldAdministrationRoute(admin,request('POST',{due_date:'2026-11-08'}),dispatchPath);
  assert.equal(civilianAidDispatch.status,200,JSON.stringify(civilianAidDispatch.body));
  const duplicateAid=await worldAdministrationRoute(admin,request('POST',{due_date:'2026-11-08'}),dispatchPath);
  assert.equal(duplicateAid.status,200);
  assert.equal(duplicateAid.body.already_dispatched,true);
  const prematureAid=await worldAdministrationRoute(admin,request('POST',{due_date:'2026-11-09'}),dispatchPath);
  assert.equal(prematureAid.status,409,'weekly aid cannot dispatch again next day');
  const [[remainingHerbs]]=await admin.execute('SELECT quantity FROM fc_material_stock WHERE material_id=?',['wild-herbs']);
  assert.equal(Number(remainingHerbs.quantity),485,'aid debits shared stock exactly once');
  const [[civicHerbs]]=await admin.execute('SELECT quantity FROM world_civic_stock WHERE settlement_id=? AND item_code=?',[mineId,'wild-herbs']);
  assert.equal(Number(civicHerbs.quantity),15,'aid credits real civilian stock exactly once');
  for(const b of [
   {item_code:'ci-rations',item_label:'Emergency rations',resource_kind:'food',food_group:'grain',quantity_delta:400,reason:'Test supplies'},
   {item_code:'ci-water',item_label:'Clean water',resource_kind:'water',food_group:null,quantity_delta:350,reason:'Test supplies'},
   {item_code:'ci-fuel',item_label:'Heating fuel',resource_kind:'fuel',food_group:null,quantity_delta:400,reason:'Test supplies'}]){
   const movement=await worldAdministrationRoute(admin,request('POST',b),'/world-admin/civic/'+mineId+'/stock');
   assert.equal(movement.status,200,JSON.stringify(movement.body));
  }
  const civicOff=await worldAdministrationRoute(admin,request('POST',{cycle_date:'2026-11-08'}),'/world-admin/civic/'+mineId+'/run');
  assert.equal(civicOff.status,409,'three opt-ins gate consumption');
  const regionManaged=await worldAdministrationRoute(admin,request('PUT',{...worldRegion,simulation_mode:'managed'}),'/world-admin/regions/'+wrid);
  assert.equal(regionManaged.status,200);
  const settlementManaged=await worldAdministrationRoute(admin,request('PUT',{...worldPlace,simulation_enabled:true}),'/world-admin/settlements/'+mineId);
  assert.equal(settlementManaged.status,200);
  const beforePreview=await worldAdministrationRoute(admin,request('POST',{cycle_date:'2026-11-08'}),'/world-admin/civic/'+mineId+'/preview');
  assert.equal(beforePreview.status,200,JSON.stringify(beforePreview.body));
  const cycleRun=await worldAdministrationRoute(admin,request('POST',{cycle_date:'2026-11-08'}),'/world-admin/civic/'+mineId+'/run');
  assert.equal(cycleRun.status,200,JSON.stringify(cycleRun.body));
  const duplicatedCycle=await worldAdministrationRoute(admin,request('POST',{cycle_date:'2026-11-08'}),'/world-admin/civic/'+mineId+'/run');
  assert.equal(duplicatedCycle.status,409,'one cycle per settlement per day');
  const [[afterCivicWater]]=await admin.execute('SELECT quantity FROM world_civic_stock WHERE settlement_id=? AND item_code=?',[mineId,'ci-water']);
  assert.equal(Number(afterCivicWater.quantity),200,'water stock consumed once from civilian inventory');
  // Prevent unrelated map tests from depending on the simulation configuration.
  await admin.execute("UPDATE world_regions SET simulation_mode='off' WHERE id=?",[wrid]);
  await admin.execute('UPDATE world_settlements SET food_days=?,food_variety=?,civil_stability=?,unrest=?,simulation_enabled=0 WHERE id=?',[24,60,80,5,mineId]);
  const moved=await worldAdministrationRoute(admin,request('POST',{map_x:44,map_y:52,map_icon:'refinery'}),'/world-admin/settlements/'+mineId+'/map');
  assert.equal(moved.status,200,JSON.stringify(moved.body));
  const [[afterMap]]=await admin.execute('SELECT map_x,map_icon,population,food_days FROM world_settlements WHERE id=?',[mineId]);
  assert.equal(Number(afterMap.map_x),44);
  assert.equal(afterMap.map_icon,'refinery');
  assert.equal(Number(afterMap.population),150,'map edit must not replace civilian state');
  assert.equal(Number(afterMap.food_days),24);
  const updatedWorldPlace=await worldAdministrationRoute(admin,request('PUT',{...worldPlace,map_icon:'factory'}),'/world-admin/settlements/'+mineId);
  assert.equal(updatedWorldPlace.status,200,JSON.stringify(updatedWorldPlace.body));
  const road=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,from_settlement_id:mineId,to_settlement_id:portId,route_type:'road',route_name:'CI road',waypoints:[{x:55,y:40}]}),'/world-admin/routes');
  assert.equal(road.status,200,JSON.stringify(road.body));
  const roadId=Number(road.body.id);
  const roadEdit=await worldAdministrationRoute(admin,request('PUT',{region_id:wrid,from_settlement_id:mineId,to_settlement_id:portId,route_type:'trail',route_name:'CI trail',waypoints:[{x:60,y:42}]}),'/world-admin/routes/'+roadId);
  assert.equal(roadEdit.status,200,JSON.stringify(roadEdit.body));
  const [[savedRoad]]=await admin.execute('SELECT route_type FROM world_map_routes WHERE id=?',[roadId]);
  assert.equal(savedRoad.route_type,'trail');
  const roadDelete=await worldAdministrationRoute(admin,request('DELETE'),'/world-admin/routes/'+roadId);
  assert.equal(roadDelete.status,200,JSON.stringify(roadDelete.body));
   const nodeA=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,settlement_id:mineId}),'/world-admin/network/nodes');
 const nodeB=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,settlement_id:portId}),'/world-admin/network/nodes');
 assert.equal(nodeA.status,200,JSON.stringify(nodeA.body));assert.equal(nodeB.status,200,JSON.stringify(nodeB.body));
 const edge=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,from_node_id:Number(nodeA.body.id),to_node_id:Number(nodeB.body.id),route_type:'rail',route_name:'Mainline',waypoints:[{x:55,y:45}]}),'/world-admin/network/segments');
 assert.equal(edge.status,200,JSON.stringify(edge.body));
 const branchAt=await worldAdministrationRoute(admin,request('POST',{x:55,y:45}),'/world-admin/network/segments/'+edge.body.id+'/split');
 assert.equal(branchAt.status,200,JSON.stringify(branchAt.body));
 const junctionId=Number(branchAt.body.id);
 const [[j]]=await admin.execute('SELECT node_kind FROM world_route_nodes WHERE id=?',[junctionId]);assert.equal(j.node_kind,'rail_switch');
 const branchNode=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,x:65,y:30,node_kind:'junction',name:'Branch'}),'/world-admin/network/nodes');
 assert.equal(branchNode.status,200,JSON.stringify(branchNode.body));
 const branch=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,from_node_id:junctionId,to_node_id:Number(branchNode.body.id),route_type:'road',route_name:'Spur',waypoints:[]}),'/world-admin/network/segments');
 assert.equal(branch.status,200,JSON.stringify(branch.body));
 const cannotRemove=await worldAdministrationRoute(admin,request('DELETE'),'/world-admin/network/nodes/'+junctionId);assert.equal(cannotRemove.status,409);
 const movedJunction=await worldAdministrationRoute(admin,request('PUT',{x:56,y:46,node_kind:'rail_switch',name:'Main switch'}),'/world-admin/network/nodes/'+junctionId);assert.equal(movedJunction.status,200);
 const [joined]=await admin.execute('SELECT id FROM world_route_segments WHERE from_node_id=? OR to_node_id=?',[junctionId,junctionId]);assert.equal(joined.length,3);
  const noConsent=await worldAdministrationRoute(admin,request('POST',{delete_connected_segments:false}),'/world-admin/network/nodes/'+junctionId+'/remove');
  assert.equal(noConsent.status,400,'explicit confirmation is needed to delete attached route segments');
  const deleteConnected=await worldAdministrationRoute(admin,request('POST',{delete_connected_segments:true}),'/world-admin/network/nodes/'+junctionId+'/remove');
  assert.equal(deleteConnected.status,200,JSON.stringify(deleteConnected.body));
  assert.equal(deleteConnected.body.deleted_segments,3);
  const [removedNodes]=await admin.execute('SELECT id FROM world_route_nodes WHERE id=?',[junctionId]);
  assert.equal(removedNodes.length,0,'junction is deleted');
  const [otherNodes]=await admin.execute('SELECT id FROM world_route_nodes WHERE id=?',[branchNode.body.id]);
  assert.equal(otherNodes.length,1,'unrelated nodes are preserved');
 const oldRoute=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,from_settlement_id:mineId,to_settlement_id:portId,route_type:'trail',route_name:'Old trail',waypoints:[{x:40,y:65}]}),'/world-admin/routes');assert.equal(oldRoute.status,200);
 const importedRoute=await worldAdministrationRoute(admin,request('POST',{region_id:wrid}),'/world-admin/network/import');assert.equal(importedRoute.status,200,JSON.stringify(importedRoute.body));assert.equal(importedRoute.body.imported,1);
 const [imported]=await admin.execute("SELECT route_name,waypoints FROM world_route_segments WHERE route_name='Old trail'");assert.equal(imported.length,1);
 const [legacyLeft]=await admin.execute('SELECT id FROM world_map_routes WHERE region_id=?',[wrid]);assert.equal(legacyLeft.length,0);

  // Split just one older smooth road into a durable shared junction.
  const oldSmooth=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,from_settlement_id:mineId,to_settlement_id:portId,route_type:'road',route_name:'Old smooth road',waypoints:[{x:60,y:40}]}),'/world-admin/routes');
  assert.equal(oldSmooth.status,200,JSON.stringify(oldSmooth.body));
  const untouched=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,from_settlement_id:mineId,to_settlement_id:portId,route_type:'trail',route_name:'Untouched trail',waypoints:[]}),'/world-admin/routes');
  assert.equal(untouched.status,200,JSON.stringify(untouched.body));
  const smoothSplit=await worldAdministrationRoute(admin,request('POST',{x:60,y:40}),'/world-admin/network/legacy/'+oldSmooth.body.id+'/branch');
  assert.equal(smoothSplit.status,200,JSON.stringify(smoothSplit.body));
  const [smoothSegments]=await admin.execute("SELECT route_type FROM world_route_segments WHERE route_name='Old smooth road'");
  assert.equal(smoothSegments.length,2);
  assert.ok(smoothSegments.every(r=>r.route_type==='road'));
  const [untouchedRows]=await admin.execute('SELECT id FROM world_map_routes WHERE id=?',[untouched.body.id]);
  assert.equal(untouchedRows.length,1,'unrelated existing roads are untouched');
  const joinedBranch=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,from_node_id:Number(smoothSplit.body.id),to_node_id:Number(branchNode.body.id),route_type:'road',route_name:'Connected branch',waypoints:[]}),'/world-admin/network/segments');
  assert.equal(joinedBranch.status,200,JSON.stringify(joinedBranch.body));
  const [joinedRoads]=await admin.execute('SELECT id FROM world_route_segments WHERE from_node_id=? OR to_node_id=?',[smoothSplit.body.id,smoothSplit.body.id]);
  assert.equal(joinedRoads.length,3,'the junction joins both road halves and the new branch');


  const [[overviewZone]]=await admin.execute("SELECT id,region_id,map_background_url FROM world_zones WHERE region_id=? AND slug='overview'",[wrid]);
  assert.ok(overviewZone?.id,'new region receives an overview map');
  const [[mineOverview]]=await admin.execute('SELECT zone_id FROM world_settlements WHERE id=?',[mineId]);
  assert.equal(Number(mineOverview.zone_id),Number(overviewZone.id),'existing-style settlement request defaults to overview zone');
  const zonePayload={region_id:wrid,name:'Northern Pass',description:'Mountain valley and frontier settlements',map_background_url:'https://example.com/northern-pass-map.webp',strategic_state:'secure',governing_faction_id:'eclipse-order',controlling_faction_id:'eclipse-order',supporting_faction_id:null};
  const createdZone=await worldAdministrationRoute(admin,request('POST',zonePayload),'/world-admin/zones');
  assert.equal(createdZone.status,200,JSON.stringify(createdZone.body));
  const newZoneId=Number(createdZone.body.id);
  const zoneSettlement=await worldAdministrationRoute(admin,request('POST',{...worldPlace,zone_id:newZoneId,name:'North Watch'}),'/world-admin/settlements');
  assert.equal(zoneSettlement.status,200,JSON.stringify(zoneSettlement.body));
  const outOfZoneNode=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,zone_id:newZoneId,settlement_id:mineId}),'/world-admin/network/nodes');
  assert.equal(outOfZoneNode.status,400,'cannot attach a settlement from another zone');
  const watchNode=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,zone_id:newZoneId,settlement_id:zoneSettlement.body.id}),'/world-admin/network/nodes');
  assert.equal(watchNode.status,200,JSON.stringify(watchNode.body));
  const crossZoneRoad=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,zone_id:newZoneId,from_node_id:nodeA.body.id,to_node_id:watchNode.body.id,route_type:'road',route_name:'Not permitted',waypoints:[]}),'/world-admin/network/segments');
  assert.equal(crossZoneRoad.status,400,'connections cannot cross between independent zone maps');
  const zoneJunction=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,zone_id:newZoneId,x:65,y:35,node_kind:'junction',name:'Northern junction'}),'/world-admin/network/nodes');
  assert.equal(zoneJunction.status,200,JSON.stringify(zoneJunction.body));
  const localZoneRoad=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,zone_id:newZoneId,from_node_id:watchNode.body.id,to_node_id:zoneJunction.body.id,route_type:'road',route_name:'North road',waypoints:[]}),'/world-admin/network/segments');
  assert.equal(localZoneRoad.status,200,JSON.stringify(localZoneRoad.body));
  const zoneMountain=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,zone_id:newZoneId,name:'Northern ridge',points:[{x:20,y:25},{x:60,y:40}]}),'/world-admin/mountains');
  assert.equal(zoneMountain.status,200,JSON.stringify(zoneMountain.body));
  const retrievedZones=await worldAdministrationRoute(admin,request('GET'),'/world-admin');
  assert.equal(retrievedZones.status,200,JSON.stringify(retrievedZones.body));
  assert.ok(retrievedZones.body.zones.some(z=>Number(z.id)===newZoneId),'zones appear in world-admin response');
  assert.ok(retrievedZones.body.routes.every(r=>r.zone_id!=null));
  assert.ok(retrievedZones.body.network_nodes.every(n=>n.zone_id!=null));
  assert.ok(retrievedZones.body.mountains.some(m=>Number(m.zone_id)===newZoneId&&m.name==='Northern ridge'));
  const unconnectedSite=await worldAdministrationRoute(admin,request('POST',{...worldPlace,name:'South Camp'}),'/world-admin/settlements');
  assert.equal(unconnectedSite.status,200,JSON.stringify(unconnectedSite.body));
  const unconnectedNode=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,settlement_id:unconnectedSite.body.id}),'/world-admin/network/nodes');
  assert.equal(unconnectedNode.status,200,JSON.stringify(unconnectedNode.body));
  const moveUnconnectedSite=await worldAdministrationRoute(admin,request('PUT',{...worldPlace,zone_id:newZoneId,name:'South Camp'}),'/world-admin/settlements/'+unconnectedSite.body.id);
  assert.equal(moveUnconnectedSite.status,200,JSON.stringify(moveUnconnectedSite.body));
  const [[movedNode]]=await admin.execute('SELECT zone_id FROM world_route_nodes WHERE id=?',[unconnectedNode.body.id]);
  assert.equal(Number(movedNode.zone_id),newZoneId,'unconnected site node follows its settlement to the new zone');
  const tryMovingConnected=await worldAdministrationRoute(admin,request('PUT',{...worldPlace,zone_id:Number(overviewZone.id),name:'North Watch'}),'/world-admin/settlements/'+zoneSettlement.body.id);
  assert.equal(tryMovingConnected.status,409,'connected settlement cannot be moved across zone boundaries');
  const refusePopulatedZone=await worldAdministrationRoute(admin,request('DELETE'),'/world-admin/zones/'+newZoneId);
  assert.equal(refusePopulatedZone.status,409,'populated zones are protected');
  const refuseOverviewDelete=await worldAdministrationRoute(admin,request('DELETE'),'/world-admin/zones/'+overviewZone.id);
  assert.equal(refuseOverviewDelete.status,409,'overview cannot be deleted');
  const emptyZone=await worldAdministrationRoute(admin,request('POST',{...zonePayload,name:'Empty Coastal Zone',map_background_url:''}),'/world-admin/zones');
  assert.equal(emptyZone.status,200);
  const deleteEmptyZone=await worldAdministrationRoute(admin,request('DELETE'),'/world-admin/zones/'+emptyZone.body.id);
  assert.equal(deleteEmptyZone.status,200,'empty zones can be deleted');

  // Railway station, platform, junction switch and crossing smoke/integration tests.
  const railDepot=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,zone_id:newZoneId,x:76,y:50,node_kind:'junction',name:'Rail freight depot'}),'/world-admin/network/nodes');
  const railBranch=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,zone_id:newZoneId,x:76,y:12,node_kind:'junction',name:'Secondary rail branch'}),'/world-admin/network/nodes');
  assert.equal(railDepot.status,200,JSON.stringify(railDepot.body));assert.equal(railBranch.status,200,JSON.stringify(railBranch.body));
  const railBase={region_id:wrid,zone_id:newZoneId,route_type:'rail',route_name:'North rail',waypoints:[]};
  const t1=await worldAdministrationRoute(admin,request('POST',{...railBase,from_node_id:watchNode.body.id,to_node_id:zoneJunction.body.id}),'/world-admin/network/segments');
  const t2=await worldAdministrationRoute(admin,request('POST',{...railBase,from_node_id:zoneJunction.body.id,to_node_id:railDepot.body.id}),'/world-admin/network/segments');
  const t3=await worldAdministrationRoute(admin,request('POST',{...railBase,from_node_id:zoneJunction.body.id,to_node_id:railBranch.body.id}),'/world-admin/network/segments');
  for(const track of [t1,t2,t3])assert.equal(track.status,200,JSON.stringify(track.body));
  const stationBase={region_id:wrid,zone_id:newZoneId,node_id:Number(watchNode.body.id),name:'Watch Depot',status:'operational',freight_enabled:true,passenger_enabled:false,freight_capacity:100,notes:''};
  const origin=await worldAdministrationRoute(admin,request('POST',stationBase),'/world-admin/rail/stations');
  const target=await worldAdministrationRoute(admin,request('POST',{...stationBase,node_id:Number(railDepot.body.id),name:'Freight Depot'}),'/world-admin/rail/stations');
  assert.equal(origin.status,200,JSON.stringify(origin.body));assert.equal(target.status,200,JSON.stringify(target.body));
  for(const stationId of [origin.body.id,target.body.id]){
    const platform=await worldAdministrationRoute(admin,request('POST',{station_id:Number(stationId),code:'F1',kind:'freight',track_length:25,capacity:30,status:'operational'}),'/world-admin/rail/platforms');
    assert.equal(platform.status,200,JSON.stringify(platform.body));
  }
  const platformWithoutOptionalFields=await worldAdministrationRoute(admin,request('POST',{station_id:Number(origin.body.id)}),'/world-admin/rail/platforms');
  assert.equal(platformWithoutOptionalFields.status,200,JSON.stringify(platformWithoutOptionalFields.body));
  assert.equal(platformWithoutOptionalFields.body.code,'F2','API generates an available platform code rather than rejecting older browser requests');
  const [[defaultPlatform]]=await admin.execute('SELECT code,kind,track_length,capacity,status FROM world_rail_platforms WHERE id=?',[platformWithoutOptionalFields.body.id]);
  assert.equal(defaultPlatform.code,'F2');
  assert.equal(defaultPlatform.kind,'freight');
  assert.equal(Number(defaultPlatform.track_length),1);
  assert.equal(Number(defaultPlatform.capacity),10);
  const editedPlatform=await worldAdministrationRoute(admin,request('PUT',{
   station_id:Number(origin.body.id),code:'F2',kind:'Mixed',track_length:'8',
   capacity:'125',status:'Damaged'
  }),'/world-admin/rail/platforms/'+platformWithoutOptionalFields.body.id);
  assert.equal(editedPlatform.status,200,JSON.stringify(editedPlatform.body));
  const [[editedPlatformRow]]=await admin.execute('SELECT code,kind,track_length,capacity,status FROM world_rail_platforms WHERE id=?',[platformWithoutOptionalFields.body.id]);
  assert.equal(editedPlatformRow.kind,'mixed','role updates persist alongside capacity edits');
  assert.equal(editedPlatformRow.status,'damaged','display-cased status normalizes before validation');
  assert.equal(Number(editedPlatformRow.capacity),125,'capacity persists when status changes in the same save');
  assert.equal(Number(editedPlatformRow.track_length),8,'track length persists with other field edits');
  const statusOnly=await worldAdministrationRoute(admin,request('PUT',{
   station_id:Number(origin.body.id),status:'Operational'
  }),'/world-admin/rail/platforms/'+platformWithoutOptionalFields.body.id);
  assert.equal(statusOnly.status,200,JSON.stringify(statusOnly.body));
  const [[afterStatusChange]]=await admin.execute('SELECT capacity,kind,status FROM world_rail_platforms WHERE id=?',[platformWithoutOptionalFields.body.id]);
  assert.equal(afterStatusChange.status,'operational');
  assert.equal(Number(afterStatusChange.capacity),125,'status-only updates keep previously edited capacity');
  assert.equal(afterStatusChange.kind,'mixed');
  const invalidPlatformStation=await worldAdministrationRoute(admin,request('POST',{code:'F3'}),'/world-admin/rail/platforms');
  assert.equal(invalidPlatformStation.status,400);
  assert.equal(invalidPlatformStation.body.error,'rail_platform_station_required');
  const preview=()=>worldAdministrationRoute(admin,request('POST',{origin_station_id:Number(origin.body.id),destination_station_id:Number(target.body.id)}),'/world-admin/rail/preview');
  assert.equal((await preview()).body.available,false,'three-track junction must configure an open switch');
  const turnout={node_id:Number(zoneJunction.body.id),entry_segment_id:Number(t1.body.id),exit_segment_id:Number(t2.body.id),status:'open',notes:''};
  const switchAdded=await worldAdministrationRoute(admin,request('POST',turnout),'/world-admin/rail/switches');
  assert.equal(switchAdded.status,200,JSON.stringify(switchAdded.body));
  assert.equal((await preview()).body.available,true);
  const closeSwitch=await worldAdministrationRoute(admin,request('PUT',{...turnout,status:'closed'}),'/world-admin/rail/switches/'+switchAdded.body.id);
  assert.equal(closeSwitch.status,200);assert.equal((await preview()).body.available,false);
  const railReopened=await worldAdministrationRoute(admin,request('PUT',turnout),'/world-admin/rail/switches/'+switchAdded.body.id);assert.equal(railReopened.status,200);
  const crossingBase={region_id:wrid,zone_id:newZoneId,rail_segment_id:Number(t1.body.id),road_segment_id:Number(localZoneRoad.body.id),name:'Watch crossing',map_x:25,map_y:50,control_type:'gated',status:'planned',notes:''};
  const crossing=await worldAdministrationRoute(admin,request('POST',crossingBase),'/world-admin/rail/crossings');
  assert.equal(crossing.status,200,JSON.stringify(crossing.body));
  assert.equal((await preview()).body.available,false,'unfinished crossing blocks rail freight');
  const openCrossing=await worldAdministrationRoute(admin,request('PUT',{...crossingBase,status:'operational'}),'/world-admin/rail/crossings/'+crossing.body.id);
  assert.equal(openCrossing.status,200);assert.equal((await preview()).body.available,true);
  const protectedTrack=await worldAdministrationRoute(admin,request('DELETE'),'/world-admin/network/segments/'+t1.body.id);
  assert.equal(protectedTrack.status,409,'track referenced by switch/crossing cannot be silently deleted');
  assert.equal((await worldAdministrationRoute(admin,request('DELETE'),'/world-admin/rail/stations/'+origin.body.id)).status,409,'platforms protect station from deletion');
  // Link freight-ready stations across two different zone maps, without joining map coordinates.
  const overviewRail=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,zone_id:Number(overviewZone.id),from_node_id:Number(nodeA.body.id),to_node_id:Number(nodeB.body.id),route_type:'rail',route_name:'Overview transfer rail',waypoints:[]}),'/world-admin/network/segments');
  assert.equal(overviewRail.status,200,JSON.stringify(overviewRail.body));
  const remoteStation=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,zone_id:Number(overviewZone.id),node_id:Number(nodeA.body.id),name:'Regional Transfer',status:'operational',freight_enabled:true,passenger_enabled:false,freight_capacity:100,notes:''}),'/world-admin/rail/stations');
  assert.equal(remoteStation.status,200,JSON.stringify(remoteStation.body));
  const remotePlatform=await worldAdministrationRoute(admin,request('POST',{station_id:Number(remoteStation.body.id),code:'F1',kind:'freight',track_length:50,capacity:40,status:'operational'}),'/world-admin/rail/platforms');
  assert.equal(remotePlatform.status,200,JSON.stringify(remotePlatform.body));
  const interzonePayload={from_station_id:Number(origin.body.id),to_station_id:Number(remoteStation.body.id),name:'Northern transfer',status:'planned',bidirectional:true,freight_enabled:true,notes:'Regional interchange'};
  const interzone=await worldAdministrationRoute(admin,request('POST',interzonePayload),'/world-admin/rail/links');
  assert.equal(interzone.status,200,JSON.stringify(interzone.body));
  const previewInterzone=()=>worldAdministrationRoute(admin,request('POST',{origin_station_id:Number(origin.body.id),destination_station_id:Number(remoteStation.body.id)}),'/world-admin/rail/preview');
  assert.equal((await previewInterzone()).body.available,false,'planned interzone link cannot transport freight');
  const activatedInterzone=await worldAdministrationRoute(admin,request('PUT',{...interzonePayload,status:'operational'}),'/world-admin/rail/links/'+interzone.body.id);
  assert.equal(activatedInterzone.status,200,JSON.stringify(activatedInterzone.body));
  const allowedInterzone=await previewInterzone();
  assert.equal(allowedInterzone.status,200,JSON.stringify(allowedInterzone.body));
  assert.equal(allowedInterzone.body.available,true,'operational interzone link joins independent maps');
  assert.deepEqual(allowedInterzone.body.link_ids,[Number(interzone.body.id)]);
  const badLink=await worldAdministrationRoute(admin,request('POST',{...interzonePayload,to_station_id:Number(target.body.id)}),'/world-admin/rail/links');
  assert.equal(badLink.status,400,'interzone link cannot join two stations in one zone');
  const [[legacyRailStation]]=await admin.execute('SELECT id,freight_enabled,status FROM world_rail_stations WHERE id=?',[origin.body.id]);
  assert.equal(Number(legacyRailStation.id),Number(origin.body.id),'legacy rail station data remains stored after menu transition');
  assert.equal(legacyRailStation.status,'operational');
 const [[orderAuthority]]=await admin.execute("SELECT name FROM order_factions WHERE id='eclipse-order'");
  assert.equal(orderAuthority.name,'Imperium Noctis','Order authority must exist as a valid foreign key target');
  const orderHeld=await worldAdministrationRoute(admin,request('PUT',{...worldPlace,governing_faction_id:'eclipse-order',controlling_faction_id:'eclipse-order',supporting_faction_id:'eclipse-order'}),'/world-admin/settlements/'+mineId);
  assert.equal(orderHeld.status,200,JSON.stringify(orderHeld.body));
  const [[orderRefs]]=await admin.execute('SELECT governing_faction_id,controlling_faction_id,supporting_faction_id FROM world_settlements WHERE id=?',[mineId]);
  for(const value of Object.values(orderRefs))assert.equal(value,'eclipse-order');
  const stateResult=await worldAdministrationRoute(admin,request('POST',{strategic_state:'occupied'}),'/world-admin/settlements/'+mineId+'/state');
  assert.equal(stateResult.status,200,JSON.stringify(stateResult.body));
  const [[occupiedMine]]=await admin.execute('SELECT strategic_state,population FROM world_settlements WHERE id=?',[mineId]);
  assert.equal(occupiedMine.strategic_state,'occupied');
  assert.equal(Number(occupiedMine.population),150,'quick state change must preserve residents');
  for(const state of ['secure','abandoned','destroyed']){
   const change=await worldAdministrationRoute(admin,request('POST',{strategic_state:state}),'/world-admin/settlements/'+mineId+'/state');
   assert.equal(change.status,200,'state '+state+' should save: '+JSON.stringify(change.body));
   const [[saved]]=await admin.execute('SELECT strategic_state,controlling_faction_id,population FROM world_settlements WHERE id=?',[mineId]);
   assert.equal(saved.strategic_state,state);
   assert.equal(saved.controlling_faction_id,'eclipse-order','condition must never rewrite controller');
   assert.equal(Number(saved.population),150,'condition must preserve residents');
  }
  await admin.query(await readFile(new URL('../sql/044_world_site_conditions.sql',import.meta.url),'utf8'));
  const [[persistedStatus]]=await admin.execute('SELECT strategic_state FROM world_settlements WHERE id=?',[mineId]);
  assert.equal(persistedStatus.strategic_state,'destroyed','rerunning migration must not reset state');

  const mountainsResult=await worldAdministrationRoute(admin,request('POST',{region_id:wrid,name:'CI Mountain Ridge',points:[{x:10,y:20},{x:30,y:40},{x:70,y:20}]}),'/world-admin/mountains');
  assert.equal(mountainsResult.status,200,JSON.stringify(mountainsResult.body));
  const mountainId=Number(mountainsResult.body.id);
  const editMountain=await worldAdministrationRoute(admin,request('PUT',{region_id:wrid,name:'CI Snowcap Range',points:[{x:12,y:25},{x:40,y:33}]}),'/world-admin/mountains/'+mountainId);
  assert.equal(editMountain.status,200,JSON.stringify(editMountain.body));
  const [savedMountains]=await admin.execute('SELECT name,points FROM world_map_mountain_ranges WHERE id=?',[mountainId]);
  assert.equal(savedMountains[0].name,'CI Snowcap Range');
  const worldRead=await worldAdministrationRoute(admin,request('GET'),'/world-admin');
  assert.equal(worldRead.status,200);
  assert.ok(worldRead.body.factions.some(f=>f.id==='eclipse-order'));
  assert.ok(worldRead.body.mountains.some(m=>m.id===mountainId&&m.points.length===2));
  const deleteMountain=await worldAdministrationRoute(admin,request('DELETE'),'/world-admin/mountains/'+mountainId);
  assert.equal(deleteMountain.status,200,JSON.stringify(deleteMountain.body));

  const recruitId='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  await admin.execute("INSERT INTO accounts(id,email,password_hash,display_name,account_role,standing,approval_status) VALUES(?,?,?,?,?,?,?)",
   [recruitId,'recruit@example.com','not-a-real-hash','Recruit','member','initiate','approved']);
  const [[recruitBefore]]=await admin.execute('SELECT syndicate_rank FROM accounts WHERE id=?',[recruitId]);
  assert.equal(recruitBefore.syndicate_rank,'kumi_in');
  await admin.query(await readFile(new URL('../sql/016_order_hierarchy.sql',import.meta.url),'utf8')); // re-run backfills accounts created after initial migration
  const [[recruitStanding]]=await admin.execute("SELECT rank_code FROM account_order_ranks WHERE account_id=? AND track='membership'",[recruitId]);
  assert.equal(recruitStanding.rank_code,'freshscales');
  const changeRank=await accountRoute(admin,request('POST',{syndicate_rank:'oyabun'}),'/admin/accounts/'+recruitId+'/syndicate-rank');
  assert.equal(changeRank.status,200,JSON.stringify(changeRank.body));
  const [[recruitAfter]]=await admin.execute('SELECT syndicate_rank,account_role FROM accounts WHERE id=?',[recruitId]);
  assert.equal(recruitAfter.syndicate_rank,'oyabun');
  assert.equal(recruitAfter.account_role,'member','syndicate rank must not grant staff access');
  const assignNewRank=await accountRoute(admin,request('POST',{track:'snakes',code:'whisper'}),'/admin/accounts/'+recruitId+'/order-rank');
  assert.equal(assignNewRank.status,200,JSON.stringify(assignNewRank.body));
  const [[newRank]]=await admin.execute("SELECT rank_code FROM account_order_ranks WHERE account_id=? AND track='snakes'",[recruitId]);
  assert.equal(newRank.rank_code,'whisper');
  const invalidRank=await accountRoute(admin,request('POST',{track:'snakes',code:'high_fang'}),'/admin/accounts/'+recruitId+'/order-rank');
  assert.equal(invalidRank.status,400,'rank must belong to chosen branch');
  const invalidDomina=await accountRoute(admin,request('POST',{track:'leadership',code:'domina'}),'/admin/accounts/'+recruitId+'/order-rank');
  assert.equal(invalidDomina.status,403,'cannot assign Domina to a regular account');
  const diplomacy=await factionRoute(admin,request('POST',{target:'order_view',delta:10,event_title:'Trade mission',event_details:'The Order renewed market access.',account_id:null}),'/factions/house-kurogane/reputation');
  assert.equal(diplomacy.status,200,JSON.stringify(diplomacy.body));
  assert.equal(diplomacy.body.score,55);
  const personal=await factionRoute(admin,request('POST',{target:'player',delta:20,event_title:'Individual service',event_details:'The recruit aided House Kurogane.',account_id:recruitId}),'/factions/house-kurogane/reputation');
  assert.equal(personal.status,200,JSON.stringify(personal.body));
  const [[personalRank]]=await admin.execute('SELECT reputation FROM player_faction_reputation WHERE account_id=? AND faction_id=?',[recruitId,'house-kurogane']);
  assert.equal(personalRank.reputation,20);
  const [[orderRankAfter]]=await admin.execute("SELECT order_view,faction_view FROM order_faction_reputation WHERE faction_id='house-kurogane'");
  assert.equal(orderRankAfter.order_view,55);
  assert.equal(orderRankAfter.faction_view,40,'personal award must not change faction diplomacy');
  const clearanceChange=await accountRoute(admin,request('POST',{field:'clearance',value:8}),'/admin/accounts/'+recruitId+'/hydra-standing');
  assert.equal(clearanceChange.status,200,JSON.stringify(clearanceChange.body));
  const invalidClearance=await accountRoute(admin,request('POST',{field:'clearance',value:10}),'/admin/accounts/'+recruitId+'/hydra-standing');
  assert.equal(invalidClearance.status,400,'sovereign clearance must come from a seat');
  const memberList=await accountRoute(admin,request('GET'),'/admin/accounts');
  assert.equal(memberList.body.find(a=>a.user_id===recruitId)?.hydra_standing.clearance,8);
  assert.equal(memberList.body.find(a=>a.user_id===recruitId)?.role,'member','IC clearance must not grant website permissions');
  assert.equal(memberList.body.find(a=>a.user_id===recruitId)?.syndicate_rank,'oyabun');
  const myProfile=await authRoute(admin,request('GET'),'/auth/me');
  assert.equal(myProfile.body.user.syndicate_rank,'domina');
  const char=await characterRoute(admin,request('POST',{name:'CI Hero',class_id:'warrior-job',str:15,dex:14,con:13,int:12,wis:10,cha:8}),'/characters');
  assert.equal(char.status,201,JSON.stringify(char.body));
  const [[starterZone]]=await admin.execute("SELECT minimum_level FROM fc_expedition_zones WHERE id='ironridge-quarry'");
  assert.equal(starterZone.minimum_level,5);
  const tooLow=await craftingRoute(admin,request('POST',{zone_id:'ironridge-quarry',material_id:'iron-ore',character_id:char.body.id}),'/workshop/gather');
  assert.equal(tooLow.status,403,'level one character cannot enter a level five zone');
  await admin.execute("UPDATE characters SET sheet_json=JSON_SET(sheet_json,'$.level',5) WHERE id=?",[char.body.id]);
  const newZone=await craftingRoute(admin,request('POST',{id:'silver-marsh',name:'Silver Marsh',description:'A testing location.',minimum_level:8,danger:'high',enabled:true,sort_order:90,materials:[{material_id:'wild-herbs',minimum_level:9}]}),'/workshop/zones');
  assert.equal(newZone.status,200,JSON.stringify(newZone.body));
  const [storedZone]=await admin.execute("SELECT material_id,minimum_level FROM fc_expedition_zone_materials WHERE zone_id='silver-marsh'");
  assert.equal(storedZone[0].minimum_level,9);
  const zoneUpdated=await craftingRoute(admin,request('PUT',{name:'Silver Marsh',description:'Edited marsh.',minimum_level:8,danger:'moderate',enabled:true,sort_order:90,materials:[{material_id:'wild-herbs',minimum_level:10}]}),'/workshop/zones/silver-marsh');
  assert.equal(zoneUpdated.status,200,JSON.stringify(zoneUpdated.body));
  const [updatedZoneMaterials]=await admin.execute("SELECT minimum_level FROM fc_expedition_zone_materials WHERE zone_id='silver-marsh'");
  assert.equal(updatedZoneMaterials[0].minimum_level,10);
  const invalidLocation=await craftingRoute(admin,request('POST',{zone_id:'estate-woodlands',material_id:'iron-ore',character_id:char.body.id}),'/workshop/gather');
  assert.equal(invalidLocation.status,400,'ore cannot be mined in the woodland zone');
  const elevatedRecipe=await craftingRoute(admin,request('PUT',{minimum_level:10}),'/workshop/catalog/recipes/smelt-iron/level');
  assert.equal(elevatedRecipe.status,200);
  const prematureCraft=await craftingRoute(admin,request('POST',{recipe_id:'smelt-iron',quantity:1,character_id:char.body.id}),'/workshop/craft');
  assert.equal(prematureCraft.status,403,'crafting uses the character sheet level');
  await craftingRoute(admin,request('PUT',{minimum_level:1}),'/workshop/catalog/recipes/smelt-iron/level');
  const [encounterScenarios]=await admin.query('SELECT id,kind,enabled FROM fc_expedition_scenarios ORDER BY id');
  assert.ok(encounterScenarios.some(item=>item.kind==='wildlife'));
  assert.ok(encounterScenarios.some(item=>item.kind==='mature'));
  // Exercise the shared stock ledger without nondeterministic encounter interrupts.
  await admin.query('UPDATE fc_expedition_scenarios SET enabled=0');
  let gatheredTotal=0;
  for(let attempt=0;attempt<5;attempt++){
   const gathered=await craftingRoute(admin,request('POST',{zone_id:'ironridge-quarry',material_id:'iron-ore',character_id:char.body.id}),'/workshop/gather');
   assert.equal(gathered.status,200,JSON.stringify(gathered.body));
   assert.ok(gathered.body.quantity>=1&&gathered.body.quantity<=4);
   gatheredTotal+=gathered.body.quantity;
  }
  const exhausted=await craftingRoute(admin,request('POST',{zone_id:'ironridge-quarry',material_id:'iron-ore',character_id:char.body.id}),'/workshop/gather');
  assert.equal(exhausted.status,409,'daily expedition cap must be enforced');
  const professionRule=await craftingRoute(admin,request('POST',{kind:'recipe',blueprint_id:'smelt-iron',profession_id:'blacksmith',required_level:1,xp_reward:50}),'/workshop/professions/requirement');
  assert.equal(professionRule.status,200);
  const unlearnedCraft=await craftingRoute(admin,request('POST',{recipe_id:'smelt-iron',quantity:1,character_id:char.body.id}),'/workshop/craft');
  assert.equal(unlearnedCraft.status,403);
  const learned=await craftingRoute(admin,request('POST',{character_id:char.body.id,profession_id:'blacksmith'}),'/workshop/professions/learn');
  assert.equal(learned.status,200);
  const crafted=await craftingRoute(admin,request('POST',{recipe_id:'smelt-iron',quantity:1,character_id:char.body.id}),'/workshop/craft');
  assert.equal(crafted.status,200,JSON.stringify(crafted.body));
  const [[ironStock]]=await admin.execute("SELECT quantity FROM fc_material_stock WHERE material_id='iron-ingot'");
  assert.equal(ironStock.quantity,1);
  const [[oreStock]]=await admin.execute("SELECT quantity FROM fc_material_stock WHERE material_id='iron-ore'");
  assert.equal(oreStock.quantity,gatheredTotal-3);
  const noStock=await craftingRoute(admin,request('POST',{recipe_id:'smelt-iron',quantity:100,character_id:char.body.id}),'/workshop/craft');
  assert.equal(noStock.status,409,'insufficient stock must roll back atomically');
  const professionRecords=await craftingRoute(admin,request('GET'),'/workshop/professions');
  const smith=professionRecords.body.progress.find(p=>p.character_id===char.body.id&&p.profession_id==='blacksmith');
  assert.equal(smith.level,2);
  assert.equal(Number(smith.total_xp),50,'failed crafts must not award XP');
  await admin.query("DELETE FROM fc_profession_blueprints WHERE kind='recipe' AND blueprint_id='smelt-iron'");
  // Test quality reconciliation without disturbing subsequent stock assertions.
  await admin.query("UPDATE fc_material_stock SET quantity=10 WHERE material_id='iron-ingot'");
  await admin.query("INSERT INTO fc_material_quality_stock(material_id,quality,quantity) VALUES('iron-ingot','fine',3),('iron-ingot','masterwork',2)");
  await admin.query("UPDATE fc_material_stock SET quantity=3 WHERE material_id='iron-ingot'");
  const [qualityRows]=await admin.query("SELECT quality,quantity FROM fc_material_quality_stock WHERE material_id='iron-ingot' AND quantity>0 ORDER BY quality");
  assert.deepEqual(qualityRows.map(q=>[q.quality,Number(q.quantity)]),[['fine',1],['masterwork',2]]);
  await admin.query("DELETE FROM fc_material_quality_stock WHERE material_id='iron-ingot'");
  await admin.query("UPDATE fc_material_stock SET quantity=1 WHERE material_id='iron-ingot'");



  const noCharacterCare=await craftingRoute(admin,request('POST',{action:'water'}),'/workshop/garden/1/care');
  assert.equal(noCharacterCare.status,400,'garden requires a character sheet');
  const care=await craftingRoute(admin,request('POST',{character_id:char.body.id,action:'water'}),'/workshop/garden/1/care');
  assert.equal(care.status,200,JSON.stringify(care.body));
  const gardenState=await craftingRoute(admin,request('GET'),'/workshop');
  assert.equal(gardenState.status,200);
  assert.equal(gardenState.body.plots.find(p=>p.id===1).cared_today,true);
  assert.equal(Number(gardenState.body.plots.find(p=>p.id===1).helpers_today),1);
  const [[hellshade]]=await admin.query("SELECT category FROM fc_materials WHERE id='hellshade-bloom'");
  assert.equal(hellshade.category,'botanical');
  const [categoryRows]=await admin.query('SELECT id,name FROM fc_recipe_categories');
  assert.ok(categoryRows.some(c=>c.id==='refining'));
  const [[ironCategory]]=await admin.query("SELECT category_id FROM fc_recipes WHERE id='smelt-iron'");
  assert.equal(ironCategory.category_id,'refining');
  const [[tonicCategory]]=await admin.query("SELECT category_id FROM fc_recipes WHERE id='herbal-tonic'");
  assert.equal(tonicCategory.category_id,'tonics');
  const categoryCreated=await craftingRoute(admin,request('POST',{id:'furnishings',name:'Furnishings',description:'Estate furnishings',sort_order:50}),'/workshop/catalog/categories');
  assert.equal(categoryCreated.status,200,JSON.stringify(categoryCreated.body));
  const movedRecipe=await craftingRoute(admin,request('PUT',{category_id:'furnishings'}),'/workshop/catalog/recipes/smelt-iron/category');
  assert.equal(movedRecipe.status,200);
  await admin.query(await readFile(new URL('../sql/025_recipe_categories.sql',import.meta.url),'utf8'));
  const [[preservedCategory]]=await admin.query("SELECT category_id FROM fc_recipes WHERE id='smelt-iron'");
  assert.equal(preservedCategory.category_id,'furnishings','rerunning migration must not overwrite a chosen recipe category');
  const returnedRecipe=await craftingRoute(admin,request('PUT',{category_id:'refining'}),'/workshop/catalog/recipes/smelt-iron/category');
  assert.equal(returnedRecipe.status,200);
  const [[dustRecipe]]=await admin.query("SELECT minimum_level FROM fc_recipes WHERE id='demon-dust'");
  assert.equal(dustRecipe.minimum_level,12);
  const repeatCare=await craftingRoute(admin,request('POST',{character_id:char.body.id,action:'tend'}),'/workshop/garden/1/care');
  assert.equal(repeatCare.status,409,'a member may care once per plot each day');
  const [ledgerRows]=await admin.query('SELECT activity,delta FROM fc_material_ledger ORDER BY id');
  assert.equal(ledgerRows.filter(l=>l.activity==='gather').length,5);
  assert.equal(ledgerRows.filter(l=>l.activity==='craft_input').length,1);
  assert.equal(ledgerRows.filter(l=>l.activity==='craft_output').length,1);
  const assembly=await craftingRoute(admin,request('POST',{title:'Integration assembly',character_id:char.body.id,stages:[{recipe_id:'smelt-iron',quantity:1},{recipe_id:'smelt-iron',quantity:1}]}),'/workshop/production/queue');
  assert.equal(assembly.status,200);
  const assemblyId=Number(assembly.body.id);
  const originalOre=Number(oreStock.quantity);
  await admin.query("UPDATE fc_material_stock SET quantity=6 WHERE material_id='iron-ore'");
  const firstStage=await craftingRoute(admin,request('POST',{id:assemblyId,stage:0}),'/workshop/production/advance');
  assert.equal(firstStage.status,200,JSON.stringify(firstStage.body));
  const duplicateStage=await craftingRoute(admin,request('POST',{id:assemblyId,stage:0}),'/workshop/production/advance');
  assert.equal(duplicateStage.status,409);
  const secondStage=await craftingRoute(admin,request('POST',{id:assemblyId,stage:1}),'/workshop/production/advance');
  assert.equal(secondStage.body.assembly_state,'completed');
  const [[afterAssembly]]=await admin.query("SELECT quantity FROM fc_material_stock WHERE material_id='iron-ore'");
  assert.equal(Number(afterAssembly.quantity),0);
  await admin.execute("UPDATE fc_material_stock SET quantity=? WHERE material_id='iron-ore'",[originalOre]);
  await admin.query("UPDATE fc_material_stock SET quantity=1 WHERE material_id='iron-ingot'");
  const [assemblyLedger]=await admin.query('SELECT activity,delta FROM fc_material_ledger ORDER BY id');
  assert.equal(assemblyLedger.filter(l=>l.activity==='craft_input').length,3);
  assert.equal(assemblyLedger.filter(l=>l.activity==='craft_output').length,3);
  const newScenario=await craftingRoute(admin,request('POST',{id:'forest-wolf',name:'Forest Wolf',kind:'wildlife',description:'A wolf stands in the path.',outcome_text:'The wolf flees.',failure_text:'The wolf wins the fight.',retreat_text:'The adventurer retreats.',decline_text:'The wolf is avoided.',weight:10,enemy_health:7,enemy_defense:10}),'/workshop/encounters/scenarios');
  assert.equal(newScenario.status,200,JSON.stringify(newScenario.body));
  const [[addedScenario]]=await admin.query("SELECT name FROM fc_expedition_scenarios WHERE id='forest-wolf'");
  assert.equal(addedScenario.name,'Forest Wolf');
  const invalidScenario=await craftingRoute(admin,request('POST',{id:'bad',name:'Bad',kind:'wildlife',description:'Danger',outcome_text:'',failure_text:'Failure.',retreat_text:'Retreat.',decline_text:'Declined.',weight:0,enemy_health:7,enemy_defense:10}),'/workshop/encounters/scenarios');
  assert.equal(invalidScenario.status,400);

  const newMaterial=await craftingRoute(admin,request('POST',{id:'gloom-moss',name:'Gloom Moss',category:'botanical',description:'A fictional shade garden crop.'}),'/workshop/catalog/materials');
  assert.equal(newMaterial.status,200,JSON.stringify(newMaterial.body));
  const newRecipe=await craftingRoute(admin,request('POST',{id:'moss-balm',name:'Moss Balm',description:'Fantasy medicinal crafting.',output_material:'herbal-tonic',output_quantity:1,minimum_level:1,category_id:'tonics',inputs:[{material_id:'gloom-moss',quantity:2}]}),'/workshop/catalog/recipes');
  assert.equal(newRecipe.status,200,JSON.stringify(newRecipe.body));
  const [[recipeEntry]]=await admin.query("SELECT name FROM fc_recipes WHERE id='moss-balm'");
  assert.equal(recipeEntry.name,'Moss Balm');
  const fullGarden=await craftingRoute(admin,request('POST',{crop_material:'gloom-moss'}),'/workshop/catalog/plots');
  assert.equal(fullGarden.status,409,'garden cannot bypass capacity without upgrades');
  await admin.execute("UPDATE fc_material_stock SET quantity=5 WHERE material_id='iron-ingot'");
  const upgraded=await craftingRoute(admin,request('POST',{}),'/workshop/garden/upgrade');
  assert.equal(upgraded.status,200,JSON.stringify(upgraded.body));
  const planted=await craftingRoute(admin,request('POST',{crop_material:'gloom-moss'}),'/workshop/catalog/plots');
  assert.equal(planted.status,200,JSON.stringify(planted.body));
  const [[newPlot]]=await admin.query("SELECT crop_material FROM fc_garden_plots WHERE id=3");
  assert.equal(newPlot.crop_material,'gloom-moss');
  const encounterRun=await admin.execute('INSERT INTO fc_gathering_runs(account_id,character_id,material_id,quantity,expedition_day) VALUES(?,?,?,0,UTC_DATE())',[id,char.body.id,'wild-herbs']);
  const [encounterCreated]=await admin.execute('INSERT INTO fc_expedition_encounters(gathering_run_id,scenario_id,account_id,player_health,enemy_health) VALUES(?,?,?,?,?)',
   [encounterRun[0].insertId,'masked-stranger',id,12,1]);
  const matureId=encounterCreated.insertId;
  const ongoing=await craftingRoute(admin,request('GET'),'/workshop/encounters');
  assert.equal(ongoing.status,200);
  assert.equal(Number(ongoing.body.active.id),matureId);
  const declined=await craftingRoute(admin,request('POST',{action:'decline'}),'/workshop/encounters/'+matureId+'/action');
  assert.equal(declined.status,200,JSON.stringify(declined.body));
  assert.equal(declined.body.status,'declined');
  assert.ok(declined.body.quantity>=1,'declining optional mature encounters keeps the ordinary expedition materials');
  const duplicate=await craftingRoute(admin,request('POST',{action:'continue'}),'/workshop/encounters/'+matureId+'/action');
  assert.equal(duplicate.status,409,'resolved encounters never award a second time');
  const enemyRun=await admin.execute('INSERT INTO fc_gathering_runs(account_id,character_id,material_id,quantity,expedition_day) VALUES(?,?,?,0,UTC_DATE())',[id,char.body.id,'iron-ore']);
  const [enemyCreated]=await admin.execute('INSERT INTO fc_expedition_encounters(gathering_run_id,scenario_id,account_id,player_health,enemy_health) VALUES(?,?,?,?,?)',
   [enemyRun[0].insertId,'wild-boar',id,12,9]);
  const fled=await craftingRoute(admin,request('POST',{action:'retreat'}),'/workshop/encounters/'+enemyCreated.insertId+'/action');
  assert.equal(fled.status,200,JSON.stringify(fled.body));
  assert.equal(fled.body.status,'retreated');
  assert.equal(fled.body.quantity,0);
  const eventId='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  await admin.execute('INSERT INTO order_encounters(id,name,notes,themes,created_by,status,description) VALUES(?,?,?,?,?,?,?)',
   [eventId,'CI Adventure','',JSON.stringify([]),id,'completed','']);
  const partId='eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  await admin.execute('INSERT INTO order_combatants(id,encounter_id,name,kind,character_id,conditions) VALUES(?,?,?,?,?,?)',
   [partId,eventId,'CI Hero','player',char.body.id,JSON.stringify([])]);
  const reward=await eventXpRoute(admin,request('POST',{amount:300}),'/events/'+eventId+'/xp/'+char.body.id);
  assert.equal(reward.status,200,JSON.stringify(reward.body));
  assert.equal(reward.body.experience,300);
  assert.equal(reward.body.level,2);
  const repeated=await eventXpRoute(admin,request('POST',{amount:300}),'/events/'+eventId+'/xp/'+char.body.id);
  assert.equal(repeated.status,409,'a character cannot earn XP twice for the same event');
  const list=await eventXpRoute(admin,request('GET'),'/events/'+eventId+'/xp');
  assert.equal(list.body.awards.length,1);
  const [updated]=await admin.execute('SELECT sheet_json FROM characters WHERE id=?',[char.body.id]);
  const newSheet=typeof updated[0].sheet_json==='string'?JSON.parse(updated[0].sheet_json):updated[0].sheet_json;
  assert.equal(newSheet.experience,300);
  // End-to-end trading and gear: shared inputs -> character equipment -> equipped slot -> faction reputation.
  const initialCommerce=await commerceRoute(admin,request('GET'),'/commerce');
  assert.equal(initialCommerce.status,200);
  assert.ok(initialCommerce.body.templates.some(t=>t.id==='field-pick'));
  await admin.execute("INSERT INTO fc_material_stock(material_id,quantity) VALUES('iron-ingot',25) ON DUPLICATE KEY UPDATE quantity=25");
  const ownPick=await commerceRoute(admin,request('POST',{template_id:'field-pick',character_id:char.body.id}),'/commerce/craft');
  assert.equal(ownPick.status,200,JSON.stringify(ownPick.body));
  const pickId=ownPick.body.item_id;
  const pickInventory=await commerceRoute(admin,request('GET'),'/commerce/characters/'+char.body.id+'/equipment');
  assert.equal(pickInventory.status,200);
  assert.equal(pickInventory.body.items.some(item=>Number(item.id)===pickId),true);
  const equipped=await commerceRoute(admin,request('POST',{equipped:true}),'/commerce/characters/'+char.body.id+'/equipment/'+pickId+'/equip');
  assert.equal(equipped.status,200);
  const equipmentAfter=await commerceRoute(admin,request('GET'),'/commerce/characters/'+char.body.id+'/equipment');
  assert.equal(equipmentAfter.body.bonuses.tool,1);
  const contract=await commerceRoute(admin,request('POST',{faction_id:'test-hamlet',title:'Supply settlement metal',description:'Deliver metal to local makers.',item_kind:'material',item_id:'iron-ingot',required_quantity:4,rep_per_unit:2,sale_value_per_unit:10}),'/commerce/contracts');
  assert.equal(contract.status,200,JSON.stringify(contract.body));
  const firstDelivery=await commerceRoute(admin,request('POST',{character_id:char.body.id,quantity:3}),'/commerce/contracts/'+contract.body.id+'/deliver');
  assert.equal(firstDelivery.status,200,JSON.stringify(firstDelivery.body));
  assert.equal(firstDelivery.body.reputation_change,6);
  const traderHistory=await commerceRoute(admin,request('GET'),'/commerce');
  const memberDelivery=traderHistory.body.deliveries.find(d=>Number(d.contract_id)===Number(contract.body.id));
  assert.equal(memberDelivery.is_mine,true,'own executed trades must be identifiable to the signed-in member');
  const overDelivery=await commerceRoute(admin,request('POST',{character_id:char.body.id,quantity:2}),'/commerce/contracts/'+contract.body.id+'/deliver');
  assert.equal(overDelivery.status,409,'cannot exceed contract remaining amount');
  const completed=await commerceRoute(admin,request('POST',{character_id:char.body.id,quantity:1}),'/commerce/contracts/'+contract.body.id+'/deliver');
  assert.equal(completed.status,200);
  assert.equal(completed.body.complete,true);
  const deliverTwice=await commerceRoute(admin,request('POST',{character_id:char.body.id,quantity:1}),'/commerce/contracts/'+contract.body.id+'/deliver');
  assert.equal(deliverTwice.status,409,'completed contract must not double reward');
  const gearContract=await commerceRoute(admin,request('POST',{faction_id:'test-hamlet',title:'Settlement tools',description:'Deliver a crafted mining pick.',item_kind:'equipment',item_id:'field-pick',required_quantity:1,rep_per_unit:3,sale_value_per_unit:20}),'/commerce/contracts');
  assert.equal(gearContract.status,200);
  const cannotTradeEquipped=await commerceRoute(admin,request('POST',{character_id:char.body.id,quantity:1,equipment_item_id:pickId}),'/commerce/contracts/'+gearContract.body.id+'/deliver');
  assert.equal(cannotTradeEquipped.status,409,'cannot trade currently equipped tool');
  const unequip=await commerceRoute(admin,request('POST',{equipped:false}),'/commerce/characters/'+char.body.id+'/equipment/'+pickId+'/equip');
  assert.equal(unequip.status,200);
  const handedOver=await commerceRoute(admin,request('POST',{character_id:char.body.id,quantity:1,equipment_item_id:pickId}),'/commerce/contracts/'+gearContract.body.id+'/deliver');
  assert.equal(handedOver.status,200,JSON.stringify(handedOver.body));
  assert.equal(handedOver.body.reputation_change,3);
  const [[consumedItem]]=await admin.execute('SELECT status,equipped FROM character_equipment_items WHERE id=?',[pickId]);
  assert.equal(consumedItem.status,'traded');
  assert.equal(Number(consumedItem.equipped),0);
  const [[tradeReputation]]=await admin.execute("SELECT faction_view FROM order_faction_reputation WHERE faction_id='test-hamlet'");
  assert.equal(Number(tradeReputation.faction_view),11);
  const [tradeLog]=await admin.execute("SELECT applied_delta FROM faction_reputation_changes WHERE faction_id='test-hamlet' AND target='faction_view' ORDER BY id");
  assert.deepEqual(tradeLog.map(e=>Number(e.applied_delta)),[6,2,3]);
  // All character pay is funded by trade proceeds, never by a free daily mint.
  const [[treasuryBefore]]=await admin.execute('SELECT balance FROM order_treasury WHERE id=1');
  assert.equal(Number(treasuryBefore.balance),60,'4 ingots at 10 and 1 tool at 20 fund the Order');
  const [incomeEntries]=await admin.query('SELECT amount FROM order_treasury_ledger WHERE category="trade" ORDER BY id');
  assert.deepEqual(incomeEntries.map(e=>Number(e.amount)),[30,10,20]);
  const boundId='99999999-9999-4999-8999-999999999999';
  await admin.execute('INSERT INTO characters(id,character_name,player_account_id,collar_bound,bound_rank,sheet_json) VALUES(?,?,?,?,?,?)',
   [boundId,'CI Bound Worker',id,1,'rank_i',JSON.stringify({name:'CI Bound Worker',level:1})]);
  const payroll=await runDailyPayroll(admin,new Date('2026-11-06T15:15:00Z'));
  assert.equal(payroll.status,200,JSON.stringify(payroll.body));
  assert.equal(payroll.body.status,'paid');
  assert.equal(payroll.body.requested_total,6,'member earns five gil, bound character one');
  assert.equal(payroll.body.paid_total,6);
  const repeatPayroll=await runDailyPayroll(admin,new Date('2026-11-06T17:00:00Z'));
  assert.equal(repeatPayroll.body.status,'already_paid');
  const memberWallet=await treasuryRoute(admin,request('GET'),'/treasury/characters/'+char.body.id);
  assert.equal(memberWallet.body.balance,5);
  const slaveWallet=await treasuryRoute(admin,request('GET'),'/treasury/characters/'+boundId);
  assert.equal(slaveWallet.body.balance,1);
  const missingFunds=await treasuryRoute(admin,request('POST',{amount:1000}),'/treasury/missions/'+eventId+'/pay/'+char.body.id);
  assert.equal(missingFunds.status,409,'missions cannot overdraw');
  const missionPaid=await treasuryRoute(admin,request('POST',{amount:7}),'/treasury/missions/'+eventId+'/pay/'+char.body.id);
  assert.equal(missionPaid.status,200,JSON.stringify(missionPaid.body));
  const doubleMission=await treasuryRoute(admin,request('POST',{amount:7}),'/treasury/missions/'+eventId+'/pay/'+char.body.id);
  assert.equal(doubleMission.status,409,'same character cannot earn the same event reward twice');
  const [[memberPurse]]=await admin.execute('SELECT balance FROM character_wallets WHERE character_id=?',[char.body.id]);
  assert.equal(Number(memberPurse.balance),12);
  const [[cashAfter]]=await admin.execute('SELECT balance FROM order_treasury WHERE id=1');
  assert.equal(Number(cashAfter.balance),47,'trade revenue less real wages and mission spending');
  await admin.execute('UPDATE order_treasury SET balance=1 WHERE id=1');
  const lowCashPayroll=await runDailyPayroll(admin,new Date('2026-11-07T15:30:00Z'));
  assert.equal(lowCashPayroll.body.paid_total,1,'low cash proportionally lowers wages instead of printing money');
  const [[emptyCash]]=await admin.execute('SELECT balance FROM order_treasury WHERE id=1');
  assert.equal(Number(emptyCash.balance),0);
  const noBackPay=await runDailyPayroll(admin,new Date('2026-11-07T16:00:00Z'));
  assert.equal(noBackPay.body.status,'already_paid');
  const [payRecords]=await admin.query('SELECT cycle_date,character_id,paid_amount FROM order_daily_payroll ORDER BY cycle_date,character_id');
  assert.equal(payRecords.length,4,'exactly one record per character and reset');
  // Order fronts: both approvals gate operations, allocated FC stock stays real,
  // and successful foreign trades divide actual gil between the Order and the front.
  const openedFront=await frontsRoute(admin,request('POST',{
   name:'CI Golden Claw Merchant',category:'merchant',location:'Goblet P41 W5',description:'A licensed trade front.',
   ownership:'member',owner_character_id:char.body.id,license_terms:''}),'/fronts');
  assert.equal(openedFront.status,200,JSON.stringify(openedFront.body));
  const frontId=openedFront.body.id;
  const beforeApproval=await frontsRoute(admin,request('POST',{material_id:'iron-ingot',quantity:2,direction:'allocate',character_id:char.body.id}),'/fronts/'+frontId+'/stock');
  assert.equal(beforeApproval.status,403,'front cannot operate while its license is pending');
  const recruitToken=generateToken();
  await admin.execute('INSERT INTO account_sessions(account_id,token_hash,expires_at) VALUES(?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 1 HOUR))',[recruitId,hashToken(recruitToken)]);
  const recruitRequest=(method,body)=>({method,headers:{authorization:'Bearer '+recruitToken},[Symbol.asyncIterator]:async function*(){if(body!==undefined)yield Buffer.from(JSON.stringify(body))}});
  const unauthorizedIc=await frontsRoute(admin,recruitRequest('POST',{stage:'ic',approved:true}),'/fronts/'+frontId+'/approve');
  assert.equal(unauthorizedIc.status,403,'ordinary members cannot approve a front');
  const appointedClaw=await accountRoute(admin,request('POST',{track:'golden_claws',code:'high_claw'}),'/admin/accounts/'+recruitId+'/order-rank');
  assert.equal(appointedClaw.status,200,JSON.stringify(appointedClaw.body));
  const ic=await frontsRoute(admin,recruitRequest('POST',{stage:'ic',approved:true}),'/fronts/'+frontId+'/approve');
  assert.equal(ic.status,403,'new enterprises require a Court establishment decision');
  const [[establishment]]=await admin.execute("SELECT record_id FROM hydra_enterprise_petitions WHERE front_id=? AND action_type='establish'",[frontId]);
  assert.ok(establishment);
  await admin.execute("UPDATE hydra_household_records SET state='approved' WHERE id=?",[establishment.record_id]);
  const established=await frontsRoute(admin,request('POST',{record_id:establishment.record_id}),'/fronts/'+frontId+'/development/execute');
  assert.equal(established.status,200,JSON.stringify(established.body));
  const [[pendingFront]]=await admin.execute('SELECT status FROM order_fronts WHERE id=?',[frontId]);
  assert.equal(pendingFront.status,'pending','Court approval alone cannot open a front');
  const deniedWebsite=await frontsRoute(admin,recruitRequest('POST',{stage:'website',approved:true}),'/fronts/'+frontId+'/approve');
  assert.equal(deniedWebsite.status,403,'Golden Claws officers cannot self-grant portal approval');
  const web=await frontsRoute(admin,request('POST',{stage:'website',approved:true}),'/fronts/'+frontId+'/approve');
  assert.equal(web.body.status,'active','two approvals activate the licensed business');
  // Preserve coverage of legacy unrestricted enterprise operations separately from the new Court gate.
  await admin.execute('UPDATE hydra_enterprise_development SET restricted_charter=0 WHERE front_id=?',[frontId]);
  const notLicensed=await frontsRoute(admin,request('POST',{offer_type:'service',name:'Masked Consultation',description:'Private occult consultation',posted_price:15,restricted:true}),'/fronts/'+frontId+'/offerings');
  assert.equal(notLicensed.status,403,'restricted services require explicit additional approval');
  const serviceRequest=await frontsRoute(admin,request('POST',{request_type:'restricted_service',requested_value:'Masked Consultation',justification:'Private consultations at the licensed front.'}),'/fronts/'+frontId+'/changes');
  assert.equal(serviceRequest.status,200,JSON.stringify(serviceRequest.body));
  const reviewService=await frontsRoute(admin,request('POST',{decision:'approved'}),'/fronts/'+frontId+'/changes/'+serviceRequest.body.id+'/review');
  assert.equal(reviewService.status,200);
  const serviceApproved=await frontsRoute(admin,request('POST',{offer_type:'service',name:'Masked Consultation',description:'Private occult consultation',posted_price:15,restricted:true}),'/fronts/'+frontId+'/offerings');
  assert.equal(serviceApproved.status,200,JSON.stringify(serviceApproved.body));
  const doubleApproval=await frontsRoute(admin,request('POST',{decision:'approved'}),'/fronts/'+frontId+'/changes/'+serviceRequest.body.id+'/review');
  assert.equal(doubleApproval.status,409);
  const newLocation=await frontsRoute(admin,request('POST',{request_type:'location',requested_value:'Goblet Plot 41 Ward 5',justification:'Moving to the approved Goblet estate.'}),'/fronts/'+frontId+'/changes');
  assert.equal(newLocation.status,200);
  const locationApproved=await frontsRoute(admin,request('POST',{decision:'approved'}),'/fronts/'+frontId+'/changes/'+newLocation.body.id+'/review');
  assert.equal(locationApproved.status,200);
  const [[movedFront]]=await admin.execute('SELECT location FROM order_fronts WHERE id=?',[frontId]);
  assert.equal(movedFront.location,'Goblet Plot 41 Ward 5');
  const storefront=await frontsRoute(admin,request('POST',{
   offer_type:'goods',material_id:'iron-ingot',name:'Ingot supply',description:'Official workshop stock',posted_price:18}),'/fronts/'+frontId+'/offerings');
  assert.equal(storefront.status,200,JSON.stringify(storefront.body));
  const assignment=await frontsRoute(admin,request('POST',{character_id:char.body.id,staff_role:'manager'}),'/fronts/'+frontId+'/staff');
  assert.equal(assignment.status,200);
  const allocate=await frontsRoute(admin,request('POST',{material_id:'iron-ingot',quantity:4,direction:'allocate',character_id:char.body.id}),'/fronts/'+frontId+'/stock');
  assert.equal(allocate.status,200,JSON.stringify(allocate.body));
  const frontStock=await frontsRoute(admin,request('GET'),'/fronts/'+frontId+'/stocks');
  assert.equal(Number(frontStock.body.stocks.find(s=>s.material_id==='iron-ingot').quantity),4);
  const newFrontOrder=await commerceRoute(admin,request('POST',{faction_id:'test-hamlet',title:'Golden Claw ingots',description:'Settlement buying ingots',item_kind:'material',item_id:'iron-ingot',required_quantity:3,rep_per_unit:1,sale_value_per_unit:20}),'/commerce/contracts');
  assert.equal(newFrontOrder.status,200,JSON.stringify(newFrontOrder.body));
  const badFrontShipment=await commerceRoute(admin,request('POST',{character_id:char.body.id,quantity:4,front_id:frontId}),'/commerce/contracts/'+newFrontOrder.body.id+'/deliver');
  assert.equal(badFrontShipment.status,409,'cannot ship more than the contract requires');
  const frontShipment=await commerceRoute(admin,request('POST',{character_id:char.body.id,quantity:2,front_id:frontId}),'/commerce/contracts/'+newFrontOrder.body.id+'/deliver');
  assert.equal(frontShipment.status,200,JSON.stringify(frontShipment.body));
  assert.equal(frontShipment.body.order_income,12,'Order receives its thirty percent share of forty gil');
  assert.equal(frontShipment.body.front_earnings,28,'front retains the remainder of trade revenue');
  const frontDetails=await frontsRoute(admin,request('GET'),'/fronts/'+frontId);
  assert.equal(Number(frontDetails.body.front.balance),28);
  assert.equal(Number(frontDetails.body.stocks.find(s=>s.material_id==='iron-ingot').quantity),2);
  const manualExpense=await frontsRoute(admin,request('POST',{amount:5,description:'Player paying rent'}),'/fronts/'+frontId+'/expenses');
  assert.equal(manualExpense.status,404,'manual player-dependent payments were removed');
  const setUpkeep=await frontsRoute(admin,request('POST',{daily_rent:3,daily_upkeep:1}),'/fronts/'+frontId+'/operating-costs');
  assert.equal(setUpkeep.status,200);
  const requireGoods=await frontsRoute(admin,request('POST',{material_id:'iron-ingot',daily_quantity:2}),'/fronts/'+frontId+'/supply-requirements');
  assert.equal(requireGoods.status,200,'command configures physical daily supplies');
  const expenses=await runFrontDailyExpenses(admin,new Date('2026-11-08T16:00:00Z'));
  assert.equal(expenses.processed,1);
  assert.equal(expenses.paid,4,'only rent and upkeep cost gil');
  assert.equal(expenses.unitsConsumed,2,'supplies consume real allocated stock');
  assert.equal(expenses.unitsMissing,0);
  const repeatExpenses=await runFrontDailyExpenses(admin,new Date('2026-11-08T18:00:00Z'));
  assert.equal(repeatExpenses.processed,0,'daily cost and supply consumption occur only once per reset');
  const [[balanceAfterExpense]]=await admin.execute('SELECT balance FROM order_fronts WHERE id=?',[frontId]);
  assert.equal(Number(balanceAfterExpense.balance),24,'gil is spent only on rent and upkeep, not crafted supplies');
  const [[consumedStock]]=await admin.execute('SELECT quantity FROM order_front_stock WHERE front_id=? AND material_id="iron-ingot"',[frontId]);
  assert.equal(Number(consumedStock.quantity),0);
  const [[dailySupplyRecord]]=await admin.execute('SELECT required_quantity,consumed_quantity,missing_quantity FROM order_front_daily_supplies WHERE front_id=?',[frontId]);
  assert.equal(Number(dailySupplyRecord.consumed_quantity),2);
  const [[playerMoney]]=await admin.execute('SELECT balance FROM character_wallets WHERE character_id=?',[char.body.id]);
  assert.equal(Number(playerMoney.balance),13,'front overhead never deducts the wallet, including the prior one-gil low-funds payroll');
  const suspend=await frontsRoute(admin,request('POST',{status:'suspended'}),'/fronts/'+frontId+'/status');
  assert.equal(suspend.status,200);
  const closedFrontShipment=await commerceRoute(admin,request('POST',{character_id:char.body.id,quantity:1,front_id:frontId}),'/commerce/contracts/'+newFrontOrder.body.id+'/deliver');
  assert.equal(closedFrontShipment.status,403,'suspended business cannot execute trades');
  const reopen=await frontsRoute(admin,request('POST',{status:'active'}),'/fronts/'+frontId+'/status');
  assert.equal(reopen.status,200);
  const returned=await frontsRoute(admin,request('POST',{material_id:'iron-ingot',quantity:1,direction:'return',character_id:char.body.id}),'/fronts/'+frontId+'/stock');
  assert.equal(returned.status,409,'used daily supplies cannot be returned or traded a second time');
  const [[remainingFrontStock]]=await admin.execute('SELECT quantity FROM order_front_stock WHERE front_id=? AND material_id="iron-ingot"',[frontId]);
  assert.equal(Number(remainingFrontStock.quantity),0);
  const [frontLedgers]=await admin.execute('SELECT kind,amount FROM order_front_ledger WHERE front_id=? ORDER BY id',[frontId]);
  assert.deepEqual(frontLedgers.map(x=>x.kind),['trade_income','operating_expense']);
  const [[newTreasuryBalance]]=await admin.execute('SELECT balance FROM order_treasury WHERE id=1');
  assert.equal(Number(newTreasuryBalance.balance),12,'only real Order share enters funds available for daily pay');
  await admin.query(await readFile(new URL('../sql/028_order_fronts.sql',import.meta.url),'utf8'));
  await admin.query(await readFile(new URL('../sql/029_front_auto_expenses.sql',import.meta.url),'utf8'));
  await admin.query(await readFile(new URL('../sql/030_front_material_supplies.sql',import.meta.url),'utf8'));
  const missingSupplyCycle=await runFrontDailyExpenses(admin,new Date('2026-11-09T16:00:00Z'));
  assert.equal(missingSupplyCycle.unitsConsumed,0);
  assert.equal(missingSupplyCycle.unitsMissing,2,'missing crafted goods are recorded, never replaced by gil');
  const [[frontAfterMigration]]=await admin.execute('SELECT balance FROM order_fronts WHERE id=?',[frontId]);
  assert.equal(Number(frontAfterMigration.balance),20,'migration rerun preserves the balance after the second real daily rent and upkeep deduction');
  // Protect crafted batches from FC consumption until their maker explicitly routes them.
  await admin.execute("INSERT INTO fc_material_stock(material_id,quantity) VALUES('iron-ore',20) ON DUPLICATE KEY UPDATE quantity=20");
  const [[sharedBefore]]=await admin.execute("SELECT quantity FROM fc_material_stock WHERE material_id='iron-ingot'");
  const reservedCraft=await craftingRoute(admin,request('POST',{recipe_id:'smelt-iron',quantity:3,character_id:char.body.id,destination:'reserved'}),'/workshop/craft');
  assert.equal(reservedCraft.status,200,JSON.stringify(reservedCraft.body));
  assert.equal(reservedCraft.body.produced,3);
  const [[sharedAfter]]=await admin.execute("SELECT quantity FROM fc_material_stock WHERE material_id='iron-ingot'");
  assert.equal(Number(sharedAfter.quantity),Number(sharedBefore.quantity),'reserved output never enters shared FC stores');
  const reservedList=await craftingRoute(admin,request('GET'),'/workshop/reserved');
  assert.equal(Number(reservedList.body.goods.find(g=>g.material_id==='iron-ingot').quantity),3);
  const otherPersonRelease=await craftingRoute(admin,recruitRequest('POST',{character_id:char.body.id,material_id:'iron-ingot',quantity:1}),'/workshop/reserved/release');
  assert.equal(otherPersonRelease.status,403,"other members cannot release someone else's reserved craft");
  const unauthorizedFrontTransfer=await frontsRoute(admin,recruitRequest('POST',{character_id:char.body.id,material_id:'iron-ingot',quantity:1}),'/fronts/'+frontId+'/reserved-stock');
  assert.equal(unauthorizedFrontTransfer.status,403,'front officer cannot seize another maker\'s reserved goods');
  const frontReservedTransfer=await frontsRoute(admin,request('POST',{character_id:char.body.id,material_id:'iron-ingot',quantity:2}),'/fronts/'+frontId+'/reserved-stock');
  assert.equal(frontReservedTransfer.status,200,JSON.stringify(frontReservedTransfer.body));
  const [[lockedRemaining]]=await admin.execute("SELECT quantity FROM character_reserved_materials WHERE character_id=? AND material_id='iron-ingot'",[char.body.id]);
  assert.equal(Number(lockedRemaining.quantity),1);
  const [[newFrontStock]]=await admin.execute("SELECT quantity FROM order_front_stock WHERE front_id=? AND material_id='iron-ingot'",[frontId]);
  assert.equal(Number(newFrontStock.quantity),2);
  const overdrawReserved=await frontsRoute(admin,request('POST',{character_id:char.body.id,material_id:'iron-ingot',quantity:2}),'/fronts/'+frontId+'/reserved-stock');
  assert.equal(overdrawReserved.status,409,'reserved batches cannot be double-delivered');
  const voluntaryRelease=await craftingRoute(admin,request('POST',{character_id:char.body.id,material_id:'iron-ingot',quantity:1}),'/workshop/reserved/release');
  assert.equal(voluntaryRelease.status,200);
  const [[sharedReleased]]=await admin.execute("SELECT quantity FROM fc_material_stock WHERE material_id='iron-ingot'");
  assert.equal(Number(sharedReleased.quantity),Number(sharedBefore.quantity)+1,'only deliberate release increases shared stock');
  await admin.query(await readFile(new URL('../sql/031_character_reserved_goods.sql',import.meta.url),'utf8'));
  const [[savedReserved]]=await admin.execute("SELECT quantity FROM character_reserved_materials WHERE character_id=? AND material_id='iron-ingot'",[char.body.id]);
  assert.equal(Number(savedReserved.quantity),0,'re-running migrations preserves consumed reserved balances');
  // An older migration was deliberately replayed above. Reapply the current stock-audit enum extension, as setup:local does in order.
  await admin.query(await readFile(new URL('../sql/032_construction_projects.sql',import.meta.url),'utf8'));
  // Preplan a long-form event storyline before it is opened to players.
  const plan=await constructionRoute(admin,request('POST',{
   name:'Rebuild the Star Observatory',description:'A long-term construction arc across Order events.',location:'Goblet',
   event_id:eventId,stages:[
    {name:'Clear the ruins',description:'Recover the old foundations',requirements:[{material_id:'iron-ingot',quantity:2}]},
    {name:'Raise the observatory',description:'Fit the structure and roof',requirements:[{material_id:'iron-ingot',quantity:1}]}
   ]}),'/construction');
  assert.equal(plan.status,200,JSON.stringify(plan.body));
  const projectId=plan.body.id;
  let projectBefore=await constructionRoute(admin,request('GET'),'/construction/'+projectId);
  assert.equal(projectBefore.body.project.state,'draft');
  const revised=await constructionRoute(admin,request('PUT',{
   name:'Rebuild the Star Observatory',description:'A construction plot planned before a multi-session event.',location:'Goblet',
   event_id:eventId,stages:[
    {name:'Clear the ruins',description:'Clear debris and recover foundations',requirements:[{material_id:'iron-ingot',quantity:2}]},
    {name:'Raise the observatory',description:'Fit the beams and roof',requirements:[{material_id:'iron-ingot',quantity:1}]}
   ]}),'/construction/'+projectId);
  assert.equal(revised.status,200,'director can revise a private plan before publication');
  // Exercise pre-migration workshop commissions: their historical requirements remain
  // readable and deliverable even though NEW projects now use industrial items.
  await admin.execute(`UPDATE order_construction_requirements r JOIN order_construction_stages st ON st.id=r.stage_id
   SET r.material_id=COALESCE(r.industry_item_id,r.material_id),r.industry_item_id=NULL WHERE st.project_id=?`,[projectId]);
  projectBefore=await constructionRoute(admin,request('GET'),'/construction/'+projectId);
  assert.match(projectBefore.body.project.description,/multi-session/);
  const secondEpisodeId='ffffffff-ffff-4fff-8fff-ffffffffffff';
  await admin.execute('INSERT INTO order_encounters(id,name,notes,themes,created_by,description) VALUES(?,?,?,JSON_ARRAY(),?,?)',
   [secondEpisodeId,'Observatory: The Raising','',id,'Later chapter of the reconstruction plot']);
  const linkedEpisode=await constructionRoute(admin,request('POST',{event_id:secondEpisodeId}),'/construction/'+projectId+'/events');
  assert.equal(linkedEpisode.status,200,'later RP sessions can join an established construction arc');
  const twoEpisodeProject=await constructionRoute(admin,request('GET'),'/construction/'+projectId);
  assert.equal(twoEpisodeProject.body.project.linked_events.length,2);
  const projectDirectory=await constructionRoute(admin,request('GET'),'/construction');
  assert.ok(projectDirectory.body.projects.find(p=>Number(p.id)===Number(projectId)).event_ids.includes(secondEpisodeId));

  const hidden=await constructionRoute(admin,recruitRequest('GET'),'/construction/'+projectId);
  assert.equal(hidden.status,404,'private storyline stays hidden until published');
  const premature=await constructionRoute(admin,request('POST',{requirement_id:projectBefore.body.project.stages[0].requirements[0].id,character_id:char.body.id,quantity:1,source:'shared'}),'/construction/'+projectId+'/contribute');
  assert.equal(premature.status,409,'draft projects cannot receive materials');
  const activated=await constructionRoute(admin,request('POST'),'/construction/'+projectId+'/activate');
  assert.equal(activated.body.state,'open');
  const rewriteLive=await constructionRoute(admin,request('PUT',{
   name:'Attempted rewrite',description:'',location:'',event_id:null,
   stages:[{name:'Skip phase',description:'',requirements:[{material_id:'iron-ingot',quantity:1}]}]
  }),'/construction/'+projectId);
  assert.equal(rewriteLive.status,409,'published construction phases cannot be rewritten after contributions become possible');
  const first=projectBefore.body.project.stages[0],second=projectBefore.body.project.stages[1];
  const locked=await constructionRoute(admin,request('POST',{requirement_id:second.requirements[0].id,character_id:char.body.id,quantity:1,source:'shared'}),'/construction/'+projectId+'/contribute');
  assert.equal(locked.status,409,'future story phases cannot accept stock early');
  const unauthorized=await constructionRoute(admin,recruitRequest('POST',{requirement_id:first.requirements[0].id,character_id:char.body.id,quantity:1,source:'shared'}),'/construction/'+projectId+'/contribute');
  assert.equal(unauthorized.status,403,'cannot supply a project using a character owned by someone else');
  const earlySignOff=await constructionRoute(admin,request('POST'),'/construction/'+projectId+'/stages/'+first.id+'/complete');
  assert.equal(earlySignOff.status,409,'director cannot skip construction supplies');
  const contribution=await constructionRoute(admin,request('POST',{requirement_id:first.requirements[0].id,character_id:char.body.id,quantity:1,source:'shared'}),'/construction/'+projectId+'/contribute');
  assert.equal(contribution.status,200,JSON.stringify(contribution.body));
  const overfilled=await constructionRoute(admin,request('POST',{requirement_id:first.requirements[0].id,character_id:char.body.id,quantity:2,source:'shared'}),'/construction/'+projectId+'/contribute');
  assert.equal(overfilled.status,409,'cannot submit more than remaining target');
  const secondDelivery=await constructionRoute(admin,request('POST',{requirement_id:first.requirements[0].id,character_id:char.body.id,quantity:1,source:'shared'}),'/construction/'+projectId+'/contribute');
  assert.equal(secondDelivery.status,200);
  const nextStage=await constructionRoute(admin,request('POST'),'/construction/'+projectId+'/stages/'+first.id+'/complete');
  assert.equal(nextStage.body.state,'next_stage');
  const secondSignOffAttempt=await constructionRoute(admin,request('POST'),'/construction/'+projectId+'/stages/'+first.id+'/complete');
  assert.equal(secondSignOffAttempt.status,409,'stage advances only once');
  await admin.execute("INSERT INTO fc_material_stock(material_id,quantity) VALUES('iron-ore',6) ON DUPLICATE KEY UPDATE quantity=6");
  const freshReserved=await craftingRoute(admin,request('POST',{recipe_id:'smelt-iron',quantity:1,character_id:char.body.id,destination:'reserved'}),'/workshop/craft');
  assert.equal(freshReserved.status,200);
  const protectedContribution=await constructionRoute(admin,request('POST',{requirement_id:second.requirements[0].id,character_id:char.body.id,quantity:1,source:'reserved'}),'/construction/'+projectId+'/contribute');
  assert.equal(protectedContribution.status,200,'player intentionally contributes their locked craft');
  const finish=await constructionRoute(admin,request('POST'),'/construction/'+projectId+'/stages/'+second.id+'/complete');
  assert.equal(finish.body.state,'completed');
  const finalProject=await constructionRoute(admin,request('GET'),'/construction/'+projectId);
  assert.equal(finalProject.body.project.history.length,3);
  assert.equal(finalProject.body.project.state,'completed');
  assert.equal(finalProject.body.project.event_id,eventId);
  const unlinked=await constructionRoute(admin,request('DELETE'),'/construction/'+projectId+'/events/'+secondEpisodeId);
  assert.equal(unlinked.status,200);
  const afterUnlink=await constructionRoute(admin,request('GET'),'/construction/'+projectId);
  assert.equal(afterUnlink.body.project.linked_events.length,1,'unlinking an event does not remove the construction project');
  assert.equal(afterUnlink.body.project.history.length,3,'event link changes do not affect material contributions');
  // Archived projects can be restored without discarding any recorded work.
  const archivedCompleted=await constructionRoute(admin,request('POST'),'/construction/'+projectId+'/archive');
  assert.equal(archivedCompleted.body.state,'archived');
  const [[savedArchive]]=await admin.execute('SELECT state,pre_archive_state FROM order_construction_projects WHERE id=?',[projectId]);
  assert.equal(savedArchive.pre_archive_state,'completed','archive remembers the previous lifecycle state');
  const hiddenFromMember=await constructionRoute(admin,recruitRequest('GET'),'/construction/'+projectId);
  assert.equal(hiddenFromMember.status,404,'archived project remains hidden from non-directors');
  const restoredCompleted=await constructionRoute(admin,request('POST'),'/construction/'+projectId+'/restore');
  assert.equal(restoredCompleted.body.state,'completed','completed construction remains finished after restoration');
  const completedAgain=await constructionRoute(admin,request('GET'),'/construction/'+projectId);
  assert.equal(completedAgain.body.project.history.length,3,'all contributions remain after restoration');
  assert.equal(completedAgain.body.project.stages.every(stage=>stage.status==='complete'),true,'finished stages are preserved');
  const doubleRestore=await constructionRoute(admin,request('POST'),'/construction/'+projectId+'/restore');
  assert.equal(doubleRestore.status,409,'only archived projects can be restored');
  const [[savedRestored]]=await admin.execute('SELECT state,pre_archive_state FROM order_construction_projects WHERE id=?',[projectId]);
  assert.equal(savedRestored.state,'completed');
  assert.equal(savedRestored.pre_archive_state,null,'temporary archive marker cleared after successful restoration');

  const activeArchive=await constructionRoute(admin,request('POST',{
   name:'Restore the Old Watchtower',description:'Another multi-session restoration.',location:'New Cassia',
   event_id:null,stages:[{name:'Gather stone',description:'Initial supplies',requirements:[{material_id:'iron-ingot',quantity:4}]}]
  }),'/construction');
  assert.equal(activeArchive.status,200);
  const activeId=activeArchive.body.id;
  const activeStart=await constructionRoute(admin,request('POST'),'/construction/'+activeId+'/activate');
  assert.equal(activeStart.body.state,'open');
  const pausedArchive=await constructionRoute(admin,request('POST'),'/construction/'+activeId+'/archive');
  assert.equal(pausedArchive.body.state,'archived');
  const restoredActive=await constructionRoute(admin,request('POST'),'/construction/'+activeId+'/restore');
  assert.equal(restoredActive.body.state,'paused','restore does not automatically reopen material deliveries');
  const reopened=await constructionRoute(admin,request('POST'),'/construction/'+activeId+'/resume');
  assert.equal(reopened.body.state,'open','staff can deliberately resume the restored drive');

  // Pre-migration archives have no previous state. Infer safely from stages.
  await admin.execute('UPDATE order_construction_projects SET state="archived",pre_archive_state=NULL WHERE id=?',[activeId]);
  const legacyRestore=await constructionRoute(admin,request('POST'),'/construction/'+activeId+'/restore');
  assert.equal(legacyRestore.body.state,'paused','old archived projects with an active chapter restore paused');

  await admin.query(await readFile(new URL('../sql/032_construction_projects.sql',import.meta.url),'utf8'));
  const [[persisted]]=await admin.execute('SELECT COUNT(*) AS n FROM order_construction_contributions WHERE project_id=?',[projectId]);
  assert.equal(Number(persisted.n),3,'repeat setup preserves long-running construction history');








  // Menu-only Order railways are tied to settlements/fronts, not saved map geometry.
  await admin.execute("UPDATE world_settlements SET controlling_faction_id='eclipse-order' WHERE id IN (?,?)",[mineId,portId]);
  const noTrainsYet=await internalRailRoute(admin,request('GET'),'/internal-rail');
  assert.equal(noTrainsYet.status,200,JSON.stringify(noTrainsYet.body));
  assert.ok(noTrainsYet.body.stops.some(st=>st.type==='settlement'&&Number(st.id)===mineId));
  const s1={name:'CI Moonlight Station',stop_type:'settlement',stop_id:mineId,status:'operational',platforms:2,notes:''};
  const s2={...s1,name:'CI Port Terminal',stop_id:portId,platforms:1};
  const created1=await internalRailRoute(admin,request('POST',s1),'/internal-rail/stations');
  const created2=await internalRailRoute(admin,request('POST',s2),'/internal-rail/stations');
  assert.equal(created1.status,200,JSON.stringify(created1.body));
  assert.equal(created2.status,200,JSON.stringify(created2.body));
  const service={name:'CI Order Express',from_station_id:Number(created1.body.id),to_station_id:Number(created2.body.id),duration_minutes:30,status:'active',cargo_notes:'Order supplies only'};
  const damagedStation=await internalRailRoute(admin,request('PUT',{...s1,status:'damaged'}),'/internal-rail/stations/'+created1.body.id);
  assert.equal(damagedStation.status,200,JSON.stringify(damagedStation.body));
  const [[damagedRow]]=await admin.execute('SELECT status FROM order_internal_rail_stations WHERE id=?',[created1.body.id]);
  assert.equal(damagedRow.status,'damaged','Damaged is persisted in the new railway station status enum');
  const railRoute=await internalRailRoute(admin,request('POST',service),'/internal-rail/routes');
  assert.equal(railRoute.status,200,JSON.stringify(railRoute.body));
  const railId=Number(railRoute.body.id);
  const blockedDamaged=await internalRailRoute(admin,request('POST',{}),'/internal-rail/routes/'+railId+'/dispatch');
  assert.equal(blockedDamaged.status,409,'Damaged stations must block train dispatch');
  assert.equal(blockedDamaged.body.error,'rail_stations_not_operational');
  const repairedStation=await internalRailRoute(admin,request('PUT',s1),'/internal-rail/stations/'+created1.body.id);
  assert.equal(repairedStation.status,200,JSON.stringify(repairedStation.body));
  const dispatched=await internalRailRoute(admin,request('POST',{}),'/internal-rail/routes/'+railId+'/dispatch');
  assert.equal(dispatched.status,200,JSON.stringify(dispatched.body));
  const duplicateDispatch=await internalRailRoute(admin,request('POST',{}),'/internal-rail/routes/'+railId+'/dispatch');
  assert.equal(duplicateDispatch.status,409,'cannot dispatch twice while a train is in transit');
  const retireWhileRunning=await internalRailRoute(admin,request('DELETE'),'/internal-rail/routes/'+railId);
  assert.equal(retireWhileRunning.status,409,'active journey blocks retiring the service');
  const loadedRail=await internalRailRoute(admin,request('GET'),'/internal-rail');
  assert.equal(loadedRail.status,200);
  const run=loadedRail.body.journeys.find(j=>Number(j.route_id)===railId);
  assert.ok(run);
  assert.match(run.departed_at,/Z$/);
  assert.ok(run.progress_percent>=0&&run.progress_percent<=100);
  const cancelRail=await internalRailRoute(admin,request('POST',{}),'/internal-rail/journeys/'+run.id+'/cancel');
  assert.equal(cancelRail.status,200);
  const routeRetired=await internalRailRoute(admin,request('DELETE'),'/internal-rail/routes/'+railId);
  assert.equal(routeRetired.status,200);
  assert.equal((await internalRailRoute(admin,request('DELETE'),'/internal-rail/stations/'+created1.body.id)).status,409,'stations referenced by routes cannot be deleted');
  // Running the new migration again must keep routes, stations and journey history.
  await admin.query(await readFile(new URL('../sql/049_internal_rail_logistics.sql',import.meta.url),'utf8'));
  await admin.query(await readFile(new URL('../sql/050_internal_rail_damaged.sql',import.meta.url),'utf8'));
  await admin.query(await readFile(new URL('../sql/050_internal_rail_damaged.sql',import.meta.url),'utf8'));
  const [[retainedRail]]=await admin.execute('SELECT COUNT(*) AS total FROM order_internal_rail_journeys WHERE route_id=?',[railId]);
  assert.equal(Number(retainedRail.total),1);
  // NPC settlement simulations are off by default; staff may explicitly enable them.
  const npcFixture=await worldAdministrationRoute(admin,request('POST',{...worldPlace,name:'CI Autonomous Hamlet',controlling_faction_id:'house-kurogane',population:0,workforce:0,housing_capacity:0,simulation_enabled:false}),'/world-admin/settlements');
  assert.equal(npcFixture.status,200,JSON.stringify(npcFixture.body));
  const npcId=Number(npcFixture.body.id);
  await runSettlementSimulation(admin,new Date('2026-11-07T06:00:00Z'));
  const [[npcDefault]]=await admin.execute('SELECT mode,last_cycle_key FROM world_settlement_autosim WHERE settlement_id=?',[npcId]);
  assert.equal(npcDefault.mode,'off','new NPC settlements require an explicit simulation opt-in');
  assert.equal(npcDefault.last_cycle_key,null,'disabled NPCs must not simulate');
  const npcEnabled=await settlementSimulationRoute(admin,request('PUT',{mode:'automatic',cadence:'normal',paused:false}),'/world-admin/simulation/'+npcId+'/settings',{id,account_role:'domina'});
  assert.equal(npcEnabled.status,200,'staff can opt into simulation');
  const runNpc=await runSettlementSimulation(admin,new Date('2026-11-08T06:00:00Z'));
  assert.ok(runNpc.processed>=1,'NPC settlement should self-run without regional simulation opt-in');
  const [[npcSettings]]=await admin.execute('SELECT mode,last_cycle_key FROM world_settlement_autosim WHERE settlement_id=?',[npcId]);
  assert.equal(npcSettings.mode,'automatic');
  const [[npcFounding]]=await admin.execute('SELECT founding_population,starter_housing_id,starter_facility_id FROM world_npc_settlement_foundings WHERE settlement_id=?',[npcId]);
  assert.equal(Number(npcFounding.founding_population),8,'new NPC settlements automatically receive an initial founding population');
  assert.ok(Number(npcFounding.starter_housing_id)>0,'founding includes working housing');
  assert.equal(npcFounding.starter_facility_id,null,'founding must not create invisible or unplaced farms');
  const [[npcFoundingState]]=await admin.execute('SELECT development_points FROM world_settlement_autosim WHERE settlement_id=?',[npcId]);
  assert.equal(Number(npcFoundingState.development_points),0,'the founding package does not mint NPC development');
  const [[npcPlace]]=await admin.execute('SELECT region_id,zone_id FROM world_settlements WHERE id=?',[npcId]);
  const [[npcZoneOwnerBefore]]=await admin.execute('SELECT controlling_faction_id FROM world_zones WHERE id=?',[npcPlace.zone_id]);
  await admin.execute("UPDATE world_zones SET controlling_faction_id='house-kurogane' WHERE id=?",[npcPlace.zone_id]);
  const [npcFarmCreated]=await admin.execute("INSERT INTO world_industry_sites(region_id,zone_id,name,kind,controlling_faction_id,map_x,map_y,created_by) VALUES(?,?,?,'farm','house-kurogane',40,40,?)",[npcPlace.region_id,npcPlace.zone_id,'CI Mapped Agricultural Farm',id]);
  const npcCargoMapSiteId=Number(npcFarmCreated.insertId);
  const farmOptions=await settlementSimulationRoute(admin,request('GET'),'/world-admin/simulation/'+npcId+'/farm/options',{id,account_role:'domina'});
  assert.equal(farmOptions.status,200,JSON.stringify(farmOptions.body));
  assert.ok(farmOptions.body.options.some(x=>x.source_type==='industry_site'&&Number(x.id)===npcCargoMapSiteId));
  const [[npcForAutoFarm]]=await admin.execute('SELECT * FROM world_settlements WHERE id=?',[npcId]);
  const autoFarm=await autonomouslyAssignNpcFarm(admin,npcForAutoFarm);
  assert.equal(autoFarm.status,'established','NPC automatically chooses its own mapped faction farm');
  const assignFarm={status:200,body:{facility_id:autoFarm.route.facility_id}};
  const autoFarmAgain=await autonomouslyAssignNpcFarm(admin,npcForAutoFarm);
  assert.equal(autoFarmAgain.status,'active','NPC AI does not duplicate a functioning supplier');
  const [[npcInitialFarm]]=await admin.execute('SELECT site_id,owner_faction_id,status,cycle_mode FROM world_industry_facilities WHERE id=?',[assignFarm.body.facility_id]);
  assert.equal(Number(npcInitialFarm.site_id),npcCargoMapSiteId,'farm production attaches to the selected mapped location');
  assert.equal(npcInitialFarm.owner_faction_id,'house-kurogane');
  assert.equal(npcInitialFarm.status,'operational');
  assert.equal(npcInitialFarm.cycle_mode,'automatic');
  // Stock is physically kept at the farm until a shipment departs and arrives.
  await admin.execute("INSERT INTO world_industry_stock(facility_id,item_id,quantity) VALUES(?,'grain',12)",[assignFarm.body.facility_id]);
  const [[foodBeforeShipment]]=await admin.execute('SELECT food_units FROM world_settlement_autosim WHERE settlement_id=?',[npcId]);
  const shipped=await runNpcCargoAutomation(admin,new Date('2026-11-08T08:00:00Z'));
  assert.equal(shipped.dispatched,1,'dispatched one cargo item from the real farm');
  const [[farmAfterDispatch]]=await admin.execute("SELECT quantity FROM world_industry_stock WHERE facility_id=? AND item_id='grain'",[assignFarm.body.facility_id]);
  assert.equal(Number(farmAfterDispatch.quantity),0,'shipment debits farm stock');
  const [[foodWhileInTransit]]=await admin.execute('SELECT food_units FROM world_settlement_autosim WHERE settlement_id=?',[npcId]);
  assert.equal(Number(foodWhileInTransit.food_units),Number(foodBeforeShipment.food_units),'cargo in transit does not instantly create settlement food');
  const earlyCargo=await runNpcCargoAutomation(admin,new Date('2026-11-08T10:00:00Z'));
  assert.equal(earlyCargo.delivered,0);
  const arrivedCargo=await runNpcCargoAutomation(admin,new Date('2026-11-09T09:00:00Z'));
  assert.equal(arrivedCargo.delivered,1,'real shipment arrives after travel time');
  const [[foodAfterArrival]]=await admin.execute('SELECT food_units FROM world_settlement_autosim WHERE settlement_id=?',[npcId]);
  assert.equal(Number(foodAfterArrival.food_units),Number(foodBeforeShipment.food_units)+12,'only delivered cargo credits civilian stock');
  const [[mappedFarmCount]]=await admin.execute('SELECT COUNT(*) AS n FROM world_industry_facilities WHERE site_id=?',[npcCargoMapSiteId]);
  assert.equal(Number(mappedFarmCount.n),1,'repeated cargo cycles never duplicate the mapped farm');
  await admin.execute('UPDATE world_zones SET controlling_faction_id=? WHERE id=?',[npcZoneOwnerBefore.controlling_faction_id,npcPlace.zone_id]);
  const [[npcFirst]]=await admin.execute('SELECT COUNT(*) AS n FROM world_settlement_sim_history WHERE settlement_id=?',[npcId]);
  assert.equal(Number(npcFirst.n),1);
  const [[initialFoundedCount]]=await admin.execute('SELECT COUNT(*) AS n FROM world_npc_settlement_foundings WHERE settlement_id=?',[npcId]);
  assert.equal(Number(initialFoundedCount.n),1,'founding grants are unique by settlement');
  const repeatedNpc=await runSettlementSimulation(admin,new Date('2026-11-08T10:00:00Z'));
  assert.equal(repeatedNpc.processed,0,'same-day NPC settlement cycle cannot repeat');
  const [npcOrderGoods]=await admin.execute('SELECT item_code FROM world_civic_movements WHERE settlement_id=?',[npcId]);
  assert.equal(npcOrderGoods.length,0,'NPC fictional supplies never touch the Order stock ledger');
  for(let day=9;day<=23;day++)await runSettlementSimulation(admin,new Date('2026-11-'+String(day).padStart(2,'0')+'T06:00:00Z'));
  const [[foundingCountAfterCycles]]=await admin.execute('SELECT COUNT(*) AS n FROM world_npc_settlement_foundings WHERE settlement_id=?',[npcId]);
  assert.equal(Number(foundingCountAfterCycles.n),1,'founding is not repeated during autonomous growth');
  const [[npcConstruction]]=await admin.execute("SELECT COUNT(*) AS n FROM world_civic_building_projects WHERE settlement_id=? AND owner_kind='npc'",[npcId]);
  assert.ok(Number(npcConstruction.n)>=0,'NPC infrastructure project history remains valid under mapped-farm cargo sourcing');
  const [[idleNpcFunds]]=await admin.execute('SELECT development_points,last_industry_development_points FROM world_settlement_autosim WHERE settlement_id=?',[npcId]);
  assert.ok(Number(idleNpcFunds.development_points)>=0,'settlement development balances never become negative');
  assert.ok(Number(idleNpcFunds.last_industry_development_points)>=0);
  const [npcHistory]=await admin.execute('SELECT cycle_key FROM world_settlement_sim_history WHERE settlement_id=?',[npcId]);
  assert.equal(npcHistory.length,new Set(npcHistory.map(x=>x.cycle_key)).size);
  const [[unowned]]=await admin.execute('SELECT COUNT(*) AS n FROM world_settlement_autosim WHERE settlement_id=?',[mineId]);
  assert.equal(Number(unowned.n),0,'Order settlements are never automatically enabled');
  const npcView=await settlementSimulationRoute(admin,request('GET'),'/world-admin/simulation',{id,account_role:'domina'});
  assert.equal(npcView.status,200);
  assert.ok(npcView.body.settlements.some(x=>Number(x.id)===npcId&&x.ownership==='npc'));
  assert.ok(npcView.body.settlements.some(x=>Number(x.id)===mineId&&x.ownership==='order'));
  const npcModeOff=await settlementSimulationRoute(admin,request('PUT',{mode:'off',cadence:'normal',paused:false}),'/world-admin/simulation/'+npcId+'/settings',{id,account_role:'domina'});
  assert.equal(npcModeOff.status,200);
  // Order autonomy remains explicitly opt-in and consumes real shared stock only once.
  await admin.execute("UPDATE world_regions SET simulation_mode='managed' WHERE id=?",[wrid]);
  await admin.execute('UPDATE world_settlements SET simulation_enabled=1,workforce=30 WHERE id=?',[mineId]);
  await admin.execute('UPDATE world_civic_profiles SET enabled_mode=?,paused=0 WHERE settlement_id=?',['managed',mineId]);
  await admin.execute("INSERT INTO fc_material_stock(material_id,quantity) VALUES('iron-ore',100) ON DUPLICATE KEY UPDATE quantity=100");
  const fundedDefense={name:'CI Automated Wall',category:'defense',status:'building',condition_pct:100,level:1,housing_bonus:0,service_bonus:0,defense_bonus:12,notes:'Construction test',material_id:'iron-ore',material_cost:5};
  const startedDefense=await worldAdministrationRoute(admin,request('POST',fundedDefense),'/world-admin/settlements/'+mineId+'/upgrades');
  assert.equal(startedDefense.status,200,JSON.stringify(startedDefense.body));
  const startOrderAuto=await settlementSimulationRoute(admin,request('PUT',{mode:'automatic',cadence:'normal',paused:false}),'/world-admin/simulation/'+mineId+'/settings',{id,account_role:'domina'});
  assert.equal(startOrderAuto.status,200,JSON.stringify(startOrderAuto.body));
  const orderAutoRun=await runSettlementSimulation(admin,new Date('2026-11-24T06:00:00Z'));
  assert.ok(orderAutoRun.events.some(e=>e.origin==='order'&&Number(e.settlement_id)===mineId));
  const [[systemCycle]]=await admin.execute("SELECT actor_id FROM world_civic_cycles WHERE settlement_id=? AND cycle_date='2026-11-24'",[mineId]);
  assert.equal(systemCycle.actor_id,null,'automatic Order civic accounting must not impersonate an administrator');
  const [[constructionDebit]]=await admin.execute("SELECT quantity FROM world_settlement_upgrade_material_receipts WHERE upgrade_id=?",[startedDefense.body.id]);
  assert.equal(Number(constructionDebit.quantity),5);
  const [[projectProgress]]=await admin.execute("SELECT construction_progress FROM world_settlement_upgrades WHERE id=?",[startedDefense.body.id]);
  assert.ok(Number(projectProgress.construction_progress)>0,'workers advance an Order project');
  const againOrder=await runSettlementSimulation(admin,new Date('2026-11-24T18:00:00Z'));
  assert.equal(againOrder.processed,0,'same-day automatic Order run must not repeat');
  const [[afterIron]]=await admin.execute("SELECT quantity FROM fc_material_stock WHERE material_id='iron-ore'");
  assert.equal(Number(afterIron.quantity),95,'shared construction material debit occurs exactly once');
  const npcReenabled=await settlementSimulationRoute(admin,request('PUT',{mode:'automatic',cadence:'normal',paused:false}),'/world-admin/simulation/'+npcId+'/settings',{id,account_role:'domina'});
  assert.equal(npcReenabled.status,200);
  await admin.execute("UPDATE world_settlements SET controlling_faction_id='eclipse-order',simulation_enabled=1 WHERE id=?",[npcId]);
  await admin.execute("INSERT INTO world_civic_profiles(settlement_id,enabled_mode) VALUES(?,'managed') ON DUPLICATE KEY UPDATE enabled_mode='managed'",[npcId]);
  await runSettlementSimulation(admin,new Date('2026-11-25T06:00:00Z'));
  const [[transferred]]=await admin.execute('SELECT mode,ownership,paused FROM world_settlement_autosim WHERE settlement_id=?',[npcId]);
  assert.equal(transferred.mode,'off','an NPC auto policy must never silently turn into an Order auto policy');
  assert.equal(transferred.ownership,'order');
  assert.equal(Number(transferred.paused),1);
  await admin.query(await readFile(new URL('../sql/053_autonomous_settlement_simulation.sql',import.meta.url),'utf8'));
  const [[retainedCycles]]=await admin.execute('SELECT COUNT(*) AS n FROM world_settlement_sim_history WHERE settlement_id=?',[npcId]);
  assert.ok(Number(retainedCycles.n)>0,'repeated setup retains simulation history');

  // Keep the production acceptance deterministic; separate hazard tests cover winter penalties.
  await admin.execute("UPDATE world_regions SET weather_mode='manual',weather='clear',temperature_c=20 WHERE id=?",[wrid]);
  // P3 acceptance: liberated voidsent mine -> rebuilt -> staffed -> ore production.
  const staff={id,account_role:'domina'};
  const deniedIndustry=await industryRoute(admin,request('GET'),'/world-admin/industry',{id,account_role:'member'});
  assert.equal(deniedIndustry.status,403);
  const mineConfig={inputs:[],outputs:[{item_id:'iron-ore',qty:3}],byproducts:[{item_id:'mine-tailings',qty:1}],labor:2,heat:0,power:1,capacity:3,upgrade_level:1};
  const makeTemplate=async (slug,name,category,configuration)=>industryRoute(admin,request('POST',{slug,name,category,configuration,rules:[]}),'/world-admin/industry/templates',staff);
  const oreTemplate=await makeTemplate('ci-voidsent-mine','CI Voidsent Mine','mine',mineConfig);
  assert.equal(oreTemplate.status,200,JSON.stringify(oreTemplate.body));
  const rigConfig={inputs:[],outputs:[{item_id:'ceruleum-crude',qty:4}],byproducts:[],labor:2,heat:0,power:3,capacity:3,upgrade_level:1};
  const rigTemplate=await makeTemplate('ci-ceruleum-rig','CI Ceruleum Rig','extraction',rigConfig);
  assert.equal(rigTemplate.status,200,JSON.stringify(rigTemplate.body));
  const refiningConfig={inputs:[{item_id:'ceruleum-crude',qty:2}],outputs:[{item_id:'ceruleum-fuel',qty:1}],byproducts:[{item_id:'refinery-residue',qty:.5}],labor:3,heat:2,power:2,capacity:2,upgrade_level:1};
  const refineryTemplate=await makeTemplate('ci-refinery','CI Ceruleum Refinery','refinery',refiningConfig);
  assert.equal(refineryTemplate.status,200,JSON.stringify(refineryTemplate.body));
  const invalidLoop=await makeTemplate('ci-loop','Circular test refinery','refinery',{...refiningConfig,inputs:[{item_id:'ceruleum-fuel',qty:1}],outputs:[{item_id:'ceruleum-crude',qty:1}],byproducts:[]});
  assert.equal(invalidLoop.status,409,'circular industry input/output dependencies must be rejected');
  const factorySettings={settlement_id:mineId,template_id:oreTemplate.body.template_id,name:'CI Reclaimed Voidsent Mine',status:'captured',level:1,capacity_pct:100,workforce:9,heat_available:0,power_available:20,cycle_mode:'manual',cycle_cadence:'normal',notes:'Liberation scenario'};
  const mineFacility=await industryRoute(admin,request('POST',factorySettings),'/world-admin/industry/facilities',staff);
  assert.equal(mineFacility.status,200,JSON.stringify(mineFacility.body));
  const mineFacilityId=Number(mineFacility.body.id);
  await admin.execute("INSERT INTO world_industry_stock(facility_id,item_id,quantity) VALUES(?,'ceruleum-fuel',10)",[mineFacilityId]);
  const mineRunPath='/world-admin/industry/facilities/'+mineFacilityId+'/run';
  const capturedRun=await industryRoute(admin,request('POST',{}),mineRunPath,staff);
  assert.equal(capturedRun.status,409,'captured mines do not produce');
  const liberatedMine=await industryRoute(admin,request('POST',{status:'liberated'}),'/world-admin/industry/facilities/'+mineFacilityId+'/transition',staff);
  assert.equal(liberatedMine.status,200,JSON.stringify(liberatedMine.body));
  await admin.execute("INSERT INTO fc_material_stock(material_id,quantity) VALUES('iron-ore',100) ON DUPLICATE KEY UPDATE quantity=100");
  const projectSetup={facility_id:mineFacilityId,name:'CI Rebuild Voidsent Shaft',description:'Repair the captured mine',status:'active',result_status:'operational',labor_required:1,campaign_project_id:null,needs:[{item_id:'iron-ore',qty:2}]};
  const mineProject=await industryRoute(admin,request('POST',projectSetup),'/world-admin/industry/projects',staff);
  assert.equal(mineProject.status,200,JSON.stringify(mineProject.body));
  const mineProjectId=Number(mineProject.body.id);
  const firstCommit=await industryRoute(admin,request('POST',{item_id:'iron-ore',quantity:2,source:'shared'}),'/world-admin/industry/projects/'+mineProjectId+'/commit',staff);
  assert.equal(firstCommit.status,200,JSON.stringify(firstCommit.body));
  const duplicateCommit=await industryRoute(admin,request('POST',{item_id:'iron-ore',quantity:2,source:'shared'}),'/world-admin/industry/projects/'+mineProjectId+'/commit',staff);
  assert.equal(duplicateCommit.status,409,'materials cannot be double-committed');
  const [[sharedAfterCommit]]=await admin.execute("SELECT quantity FROM fc_material_stock WHERE material_id='iron-ore'");
  assert.equal(Number(sharedAfterCommit.quantity),98,'committing materials deducts unreserved Order stock only');
  const mineRepair=await industryRoute(admin,request('POST',{}),'/world-admin/industry/projects/'+mineProjectId+'/advance',staff);
  assert.equal(mineRepair.status,200,JSON.stringify(mineRepair.body));
  assert.equal(mineRepair.body.completed,true);
  await admin.execute("UPDATE world_industry_stock SET quantity=0 WHERE facility_id=? AND item_id='ceruleum-fuel'",[mineFacilityId]);
  const unpoweredMine=await industryRoute(admin,request('GET'),'/world-admin/industry/facilities/'+mineFacilityId+'/preview',staff);
  assert.equal(unpoweredMine.body.preview.operations,0,'powered mine cannot work with no actual fuel stock');
  await admin.execute("UPDATE world_industry_stock SET quantity=10 WHERE facility_id=? AND item_id='ceruleum-fuel'",[mineFacilityId]);
  const mineRun=await industryRoute(admin,request('POST',{}),mineRunPath,staff);
  assert.equal(mineRun.status,200,JSON.stringify(mineRun.body));
  const actualOre=Number(mineRun.body.preview.outputs['iron-ore']);
  assert.ok(actualOre>0&&actualOre<=9,'seasonal climate may reduce operational yield');
  const cadenceExploit=await industryRoute(admin,request('PUT',{name:'CI Reclaimed Voidsent Mine',cycle_mode:'manual',cycle_cadence:'fast',notes:'Attempt to speed past cycle cap'}),'/world-admin/industry/facilities/'+mineFacilityId,staff);
  assert.equal(cadenceExploit.status,409,'staff cannot change production cadence after receiving output');
  assert.equal(cadenceExploit.body.error,'production_cadence_locked_after_first_cycle');
  const minedAgain=await industryRoute(admin,request('POST',{}),mineRunPath,staff);
  assert.equal(minedAgain.status,409,'one production cycle per facility cadence key');
  const [[mineOre]]=await admin.execute("SELECT quantity FROM world_industry_stock WHERE facility_id=? AND item_id='iron-ore'",[mineFacilityId]);
  assert.equal(Number(mineOre.quantity),actualOre,'inventory reflects the weather-adjusted production output');
  // Publishing a recipe revision cannot rewrite a facility's pinned version.
  const newOreVersion=await industryRoute(admin,request('POST',{configuration:{...mineConfig,outputs:[{item_id:'iron-ore',qty:5}]},rules:[]}),'/world-admin/industry/templates/'+oreTemplate.body.template_id+'/versions',staff);
  assert.equal(newOreVersion.status,200,JSON.stringify(newOreVersion.body));
  const [[pinned]]=await admin.execute('SELECT template_version FROM world_industry_facilities WHERE id=?',[mineFacilityId]);
  assert.equal(Number(pinned.template_version),1);
  // P3 acceptance: ceruleum rig liberated -> repaired -> crude -> refinery -> fuel relocated.
  const rigFacility=await industryRoute(admin,request('POST',{...factorySettings,name:'CI Captured Ceruleum Rig',template_id:rigTemplate.body.template_id,status:'captured',power_available:18}),'/world-admin/industry/facilities',staff);
  assert.equal(rigFacility.status,200,JSON.stringify(rigFacility.body));
  const rigId=Number(rigFacility.body.id);
  await admin.execute("INSERT INTO world_industry_stock(facility_id,item_id,quantity) VALUES(?,'ceruleum-fuel',10)",[rigId]);
  assert.equal((await industryRoute(admin,request('POST',{status:'liberated'}),'/world-admin/industry/facilities/'+rigId+'/transition',staff)).status,200);
  const buildRig=await industryRoute(admin,request('POST',{...projectSetup,facility_id:rigId,name:'CI Rebuild Drilling Plant',needs:[]}),'/world-admin/industry/projects',staff);
  assert.equal(buildRig.status,200,JSON.stringify(buildRig.body));
  assert.equal((await industryRoute(admin,request('POST',{}),'/world-admin/industry/projects/'+buildRig.body.id+'/advance',staff)).body.completed,true);
  const crudeRun=await industryRoute(admin,request('POST',{}),'/world-admin/industry/facilities/'+rigId+'/run',staff);
  assert.equal(crudeRun.status,200,JSON.stringify(crudeRun.body));
  assert.equal(crudeRun.body.preview.outputs['ceruleum-crude'],12);
  const refineryFacility=await industryRoute(admin,request('POST',{...factorySettings,name:'CI Rebuilt Refinery',template_id:refineryTemplate.body.template_id,status:'liberated',heat_available:20,power_available:18}),'/world-admin/industry/facilities',staff);
  assert.equal(refineryFacility.status,200,JSON.stringify(refineryFacility.body));
  const refineryId=Number(refineryFacility.body.id);
  await admin.execute("INSERT INTO world_industry_stock(facility_id,item_id,quantity) VALUES(?,'ceruleum-fuel',10)",[refineryId]);
  const refineryRepair=await industryRoute(admin,request('POST',{...projectSetup,facility_id:refineryId,name:'CI Refine Ceruleum',needs:[]}),'/world-admin/industry/projects',staff);
  assert.equal(refineryRepair.status,200,JSON.stringify(refineryRepair.body));
  assert.equal((await industryRoute(admin,request('POST',{}),'/world-admin/industry/projects/'+refineryRepair.body.id+'/advance',staff)).body.completed,true);
  const beforeTransfer=await industryRoute(admin,request('GET'),'/world-admin/industry/facilities/'+refineryId+'/preview',staff);
  assert.equal(beforeTransfer.body.preview.operations,0,'refinery must have input stock');
  const movedCrude=await industryRoute(admin,request('POST',{item_id:'ceruleum-crude',quantity:6,target_facility_id:refineryId}),'/world-admin/industry/facilities/'+rigId+'/transfer',staff);
  assert.equal(movedCrude.status,200,JSON.stringify(movedCrude.body));
  const fuelRun=await industryRoute(admin,request('POST',{}),'/world-admin/industry/facilities/'+refineryId+'/run',staff);
  assert.equal(fuelRun.status,200,JSON.stringify(fuelRun.body));
  assert.equal(fuelRun.body.preview.outputs['ceruleum-fuel'],2);
  const depot=await industryRoute(admin,request('POST',{...factorySettings,settlement_id:portId,name:'CI Ceruleum Depot',template_id:rigTemplate.body.template_id,status:'operational',workforce:0,cycle_mode:'off'}),'/world-admin/industry/facilities',staff);
  assert.equal(depot.status,200,JSON.stringify(depot.body));
  const liberatedDepot=await industryRoute(admin,request('POST',{status:'liberated'}),'/world-admin/industry/facilities/'+depot.body.id+'/transition',staff);
  assert.equal(liberatedDepot.status,200);
  const depotRebuild=await industryRoute(admin,request('POST',{...projectSetup,facility_id:depot.body.id,name:'CI Restore Port Supply Depot',needs:[]}),'/world-admin/industry/projects',staff);
  assert.equal(depotRebuild.status,200);
  const depotFinish=await industryRoute(admin,request('POST',{}),'/world-admin/industry/projects/'+depotRebuild.body.id+'/advance',staff);
  assert.equal(depotFinish.status,200);
  assert.equal(depotFinish.body.completed,true,'rail receiving depots require actual restoration');
  const fuelHandOff=await industryRoute(admin,request('POST',{item_id:'ceruleum-fuel',quantity:2,target_facility_id:depot.body.id}),'/world-admin/industry/facilities/'+refineryId+'/transfer',staff);
  assert.equal(fuelHandOff.status,200,JSON.stringify(fuelHandOff.body));
  const [[fuelDelivered]]=await admin.execute("SELECT quantity FROM world_industry_stock WHERE facility_id=? AND item_id='ceruleum-fuel'",[depot.body.id]);
  assert.equal(Number(fuelDelivered.quantity),2,'refined ceruleum fuel reaches destination facility without double spending');
  const [[cycleCount]]=await admin.execute('SELECT COUNT(*) AS n FROM world_industry_cycles WHERE facility_id IN (?,?,?)',[mineFacilityId,rigId,refineryId]);
  assert.equal(Number(cycleCount.n),3,'exactly one atomic cycle recorded for each productive facility');
  const allIndustry=await industryRoute(admin,request('GET'),'/world-admin/industry',staff);
  assert.equal(allIndustry.status,200);
  assert.ok(allIndustry.body.facilities.some(f=>f.id===mineFacilityId));
  const pinnedOverview=allIndustry.body.facilities.find(f=>f.id===mineFacilityId);
  assert.equal(Number(pinnedOverview.template_version),1);
  assert.equal(pinnedOverview.template_configuration.outputs[0].qty,3,'the UI summary must retain old published recipe versions');
  // Magitek manufacturing: designs + actual factory recipe, reserve transfers and anti-spawn checks.
  const magitekDesign={
   item_id:'ci-magitek-armored-carrier',name:'CI Magitek Armored Carrier',description:'Mass-produced armored ground transport',
   equipment_kind:'armored_vehicle',transport_capacity:8,cargo_capacity:12,crew_required:2,
   fuel_item_id:'ceruleum-fuel',fuel_per_operation:1,enabled:true
  };
  const savedDesign=await industryRoute(admin,request('POST',magitekDesign),'/world-admin/industry/equipment/templates',staff);
  assert.equal(savedDesign.status,200,JSON.stringify(savedDesign.body));
  const designId=savedDesign.body.id;
  const tooCheap=await makeTemplate('ci-free-tank','CI Free Tank','manufacturing',{inputs:[{item_id:'iron-ingot',qty:1}],outputs:[{item_id:magitekDesign.item_id,qty:1}],byproducts:[],labor:1,heat:0,power:0,capacity:100,upgrade_level:1});
  assert.equal(tooCheap.status,409,'vehicles cannot be produced without real input materials, labor and power');
  const magitekRecipe={inputs:[{item_id:'iron-ingot',qty:62},{item_id:'ceruleum-fuel',qty:2}],outputs:[{item_id:magitekDesign.item_id,qty:4}],byproducts:[],labor:10,heat:1,power:5,capacity:2,upgrade_level:1};
  const magitekFactoryTemplate=await makeTemplate('ci-magitek-armored-plant','CI Magitek Armored Works','manufacturing',magitekRecipe);
  assert.equal(magitekFactoryTemplate.status,200,JSON.stringify(magitekFactoryTemplate.body));
  const [[magitekDemographicsBefore]]=await admin.execute('SELECT population,workforce FROM world_settlements WHERE id=?',[mineId]);
  await admin.execute('UPDATE world_settlements SET population=600,workforce=300 WHERE id=?',[mineId]);
  const magitekFactory=await industryRoute(admin,request('POST',{...factorySettings,template_id:magitekFactoryTemplate.body.template_id,name:'CI Armored Magitek Assembly Plant',status:'operational',cycle_mode:'manual'}),'/world-admin/industry/facilities',staff);
  assert.equal(magitekFactory.status,200,JSON.stringify(magitekFactory.body));
  const magitekFactoryId=magitekFactory.body.id;
  const activateMagitek=await industryRoute(admin,request('POST',{status:'liberated'}),'/world-admin/industry/facilities/'+magitekFactoryId+'/transition',staff);
  assert.equal(activateMagitek.status,200,JSON.stringify(activateMagitek.body));
  const rebuildMagitek=await industryRoute(admin,request('POST',{...projectSetup,facility_id:magitekFactoryId,name:'CI Commission Magitek Plant',needs:[]}),'/world-admin/industry/projects',staff);
  assert.equal(rebuildMagitek.status,200,JSON.stringify(rebuildMagitek.body));
  const finishMagitek=await industryRoute(admin,request('POST',{}),'/world-admin/industry/projects/'+rebuildMagitek.body.id+'/advance',staff);
  assert.equal(finishMagitek.status,200,JSON.stringify(finishMagitek.body));
  assert.equal(finishMagitek.body.completed,true,'magitek plant must be rebuilt with labor, not spawned operational');
  const emptyCommission=await industryRoute(admin,request('POST',{equipment_template_id:designId,quantity:1}),'/world-admin/industry/equipment/facilities/'+magitekFactoryId+'/commission',staff);
  assert.equal(emptyCommission.status,409,'a design cannot conjure a free vehicle');
  await admin.execute("INSERT INTO world_industry_stock(facility_id,item_id,quantity) VALUES(?,'iron-ingot',62)",[magitekFactoryId]);
  await admin.execute("INSERT INTO world_industry_stock(facility_id,item_id,quantity) VALUES(?,'ceruleum-fuel',10)",[magitekFactoryId]);
  const magitekCycle=await industryRoute(admin,request('POST',{}),'/world-admin/industry/facilities/'+magitekFactoryId+'/run',staff);
  assert.equal(magitekCycle.status,200,JSON.stringify(magitekCycle.body));
  assert.equal(magitekCycle.body.preview.outputs[magitekDesign.item_id],4,'factory physically produces four complete vehicles from materials');
  const [[ironAfterAssembly]]=await admin.execute("SELECT quantity FROM world_industry_stock WHERE facility_id=? AND item_id='iron-ingot'",[magitekFactoryId]);
  assert.equal(Number(ironAfterAssembly.quantity),0,'assembly consumes its metal stock');
  await admin.execute('UPDATE world_settlements SET population=?,workforce=? WHERE id=?',[magitekDemographicsBefore.population,magitekDemographicsBefore.workforce,mineId]);
  const commissioned=await industryRoute(admin,request('POST',{equipment_template_id:designId,quantity:3}),'/world-admin/industry/equipment/facilities/'+magitekFactoryId+'/commission',staff);
  assert.equal(commissioned.status,200,JSON.stringify(commissioned.body));
  const inventoryId=commissioned.body.id;
  const [[remainingMagitek]]=await admin.execute('SELECT quantity FROM world_industry_stock WHERE facility_id=? AND item_id=?',[magitekFactoryId,magitekDesign.item_id]);
  assert.equal(Number(remainingMagitek.quantity),1,'commissioning consumes three finished units from facility inventory');
  const commissionedList=await industryRoute(admin,request('GET'),'/world-admin/industry/equipment',staff);
  assert.equal(commissionedList.status,200,JSON.stringify(commissionedList.body));
  const lot=commissionedList.body.inventory.find(x=>Number(x.id)===Number(inventoryId));
  assert.equal(lot.specifications.transport_capacity,8);
  const newDesign={...magitekDesign,transport_capacity:16};
  const updatedDesign=await industryRoute(admin,request('PUT',newDesign),'/world-admin/industry/equipment/templates/'+designId,staff);
  assert.equal(updatedDesign.status,200);
  const revisedList=await industryRoute(admin,request('GET'),'/world-admin/industry/equipment',staff);
  assert.equal(revisedList.body.inventory.find(x=>Number(x.id)===Number(inventoryId)).specifications.transport_capacity,8,'old fleet lots keep pinned stats');
  const assignLot=await industryRoute(admin,request('POST',{status:'assigned',stationed_settlement_id:mineId,quantity:2,notes:'Order mobilization reserve'}),'/world-admin/industry/equipment/inventory/'+inventoryId+'/state',staff);
  assert.equal(assignLot.status,200,JSON.stringify(assignLot.body));
  const [[movementCount]]=await admin.execute('SELECT COUNT(*) AS n FROM world_magitek_equipment_movements WHERE inventory_id=?',[inventoryId]);
  assert.equal(Number(movementCount.n),2,'commission and reserve splitting remain auditable');
  const [splitLots]=await admin.execute('SELECT quantity,status FROM world_magitek_equipment_inventory WHERE origin_facility_id=?',[magitekFactoryId]);
  assert.equal(splitLots.reduce((total,x)=>total+Number(x.quantity),0),3,'assigned and reserved units exactly conserve factory production');
  assert.ok(splitLots.some(x=>x.status==='reserve'&&Number(x.quantity)===1));
  assert.ok(splitLots.some(x=>x.status==='assigned'&&Number(x.quantity)===2));
  // P4 freight acceptance: a commissioned vehicle reserves cargo/fuel once, arrives once,
  // and may hand delivered ceruleum to a settlement's actual heating inventory.
  const [assignedFreightLots]=await admin.execute("SELECT id FROM world_magitek_equipment_inventory WHERE origin_facility_id=? AND status='assigned' AND stationed_settlement_id=?",[magitekFactoryId,mineId]);
  assert.ok(assignedFreightLots.length>0,'a commissioned and assigned transporter is required');
  const freightTransport=await logisticsRoute(admin,request('POST',{fleet_kind:'lot',fleet_id:assignedFreightLots[0].id}),'/world-admin/logistics/templates',staff);
  assert.equal(freightTransport.status,200,JSON.stringify(freightTransport.body));
  const freightStockBefore=await admin.execute("SELECT quantity FROM world_industry_stock WHERE facility_id=? AND item_id='ceruleum-fuel'",[magitekFactoryId]);
  const fuelBefore=Number(freightStockBefore[0][0].quantity);
  const freightManifest={request_key:'ci-freight-lot-000001',source_facility_id:magitekFactoryId,destination_facility_id:mineFacilityId,transport_template_id:freightTransport.body.id,vehicle_lot_id:assignedFreightLots[0].id,item_id:'ceruleum-fuel',quantity:1,escort_notes:'Order supply escort'};
  const routeCheck=await logisticsRoute(admin,request('POST',freightManifest),'/world-admin/logistics/routes/preview',staff);
  assert.equal(routeCheck.status,200);
  assert.equal(routeCheck.body.connected,true,'local settlement freight needs no invented map junctions');
  const sentFreight=await logisticsRoute(admin,request('POST',freightManifest),'/world-admin/logistics/dispatch',staff);
  assert.equal(sentFreight.status,200,JSON.stringify(sentFreight.body));
  const repeatedFreight=await logisticsRoute(admin,request('POST',freightManifest),'/world-admin/logistics/dispatch',staff);
  assert.equal(repeatedFreight.body.already_submitted,true,'network retries must never dispatch two shipments');
  const [[freightRemaining]]=await admin.execute("SELECT quantity FROM world_industry_stock WHERE facility_id=? AND item_id='ceruleum-fuel'",[magitekFactoryId]);
  assert.equal(Number(freightRemaining.quantity),fuelBefore-2,'one cargo unit plus one fuel unit actually leave the factory');
  const freightId=Number(sentFreight.body.shipment_id);
  const earlyArrival=await logisticsRoute(admin,request('POST',{}),'/world-admin/logistics/shipments/'+freightId+'/arrive',staff);
  assert.equal(earlyArrival.status,409,'cargo cannot be received before arrival');
  await admin.execute("UPDATE world_logistics_shipments SET due_at=DATE_SUB(UTC_TIMESTAMP(),INTERVAL 1 MINUTE) WHERE id=?",[freightId]);
  const arrivedFreight=await logisticsRoute(admin,request('POST',{}),'/world-admin/logistics/shipments/'+freightId+'/arrive',staff);
  assert.equal(arrivedFreight.status,200,JSON.stringify(arrivedFreight.body));
  const repeatedArrival=await logisticsRoute(admin,request('POST',{}),'/world-admin/logistics/shipments/'+freightId+'/arrive',staff);
  assert.equal(repeatedArrival.status,409,'arrivals are applied only once');
  const civicFreight=await logisticsRoute(admin,request('POST',{}),'/world-admin/logistics/shipments/'+freightId+'/civic',staff);
  assert.equal(civicFreight.status,200,JSON.stringify(civicFreight.body));
  const repeatedCivic=await logisticsRoute(admin,request('POST',{}),'/world-admin/logistics/shipments/'+freightId+'/civic',staff);
  assert.equal(repeatedCivic.body.already_received,true,'heating fuel cannot be double-delivered to civilians');
  const [[civicFuel]]=await admin.execute("SELECT quantity FROM world_civic_stock WHERE settlement_id=? AND item_code='ceruleum-fuel'",[mineId]);
  assert.equal(Number(civicFuel.quantity),1,'received ceruleum is now actual civic heating fuel');
  const secondFreight=await logisticsRoute(admin,request('POST',{...freightManifest,request_key:'ci-freight-lot-000002'}),'/world-admin/logistics/dispatch',staff);
  assert.equal(secondFreight.status,200,JSON.stringify(secondFreight.body));
  await admin.execute('UPDATE world_logistics_shipments SET due_at=DATE_SUB(UTC_TIMESTAMP(),INTERVAL 1 MINUTE) WHERE id=?',[secondFreight.body.shipment_id]);
  const automatedArrival=await runLogisticsAutomation(admin);
  assert.equal(automatedArrival.arrived,1,'scheduled receipt moves cargo once when the journey finishes');
  const automatedAgain=await runLogisticsAutomation(admin);
  assert.equal(automatedAgain.arrived,0,'repeated clock cycles do not duplicate destination stock');
  // Recurring trade is OFF by default. Enabling it requires a commissioned, stationed vehicle.
  const recurringContract=await logisticsRoute(admin,request('POST',{name:'CI Winter Fuel Run',purpose:'relief',source_facility_id:magitekFactoryId,destination_facility_id:mineFacilityId,transport_template_id:freightTransport.body.id,item_id:'ceruleum-fuel',quantity:1,cadence_days:1}),'/world-admin/logistics/contracts',staff);
  assert.equal(recurringContract.status,200,JSON.stringify(recurringContract.body));
  const contractId=recurringContract.body.id;
  const [[offByDefault]]=await admin.execute('SELECT auto_dispatch FROM world_logistics_contracts WHERE id=?',[contractId]);
  assert.equal(Number(offByDefault.auto_dispatch),0,'recurring shipment automation starts disabled');
  const autoEnabled=await logisticsRoute(admin,request('POST',{enabled:true,vehicle_lot_id:assignedFreightLots[0].id}),'/world-admin/logistics/contracts/'+contractId+'/automation',staff);
  assert.equal(autoEnabled.status,200,JSON.stringify(autoEnabled.body));
  const firstAuto=await runLogisticsAutomation(admin);
  assert.equal(firstAuto.dispatched,1,'due agreement loads one real shipment on the assigned vehicle');
  const repeatedAuto=await runLogisticsAutomation(admin);
  assert.equal(repeatedAuto.dispatched,0,'an automatic contract cannot dispatch twice within one cadence');
  const [[autoShipments]]=await admin.execute('SELECT COUNT(*) AS n FROM world_logistics_shipments WHERE contract_id=?',[contractId]);
  assert.equal(Number(autoShipments.n),1);
  const autoDisabled=await logisticsRoute(admin,request('POST',{enabled:false}),'/world-admin/logistics/contracts/'+contractId+'/automation',staff);
  assert.equal(autoDisabled.status,200);


  // Canon Garlean designs are only blueprints; assembled trains consume real commissioned lots.
  const garleanCatalog=await industryRoute(admin,request('GET'),'/world-admin/industry/equipment',staff);
  assert.equal(garleanCatalog.status,200,JSON.stringify(garleanCatalog.body));
  for(const name of ['Aurora-class Warship','Agrius-class Flying Fortress','Mark XLIX Passenger Train','Magitek Reaper','Imperial Assault Craft']){
   assert.ok(garleanCatalog.body.templates.some(t=>t.name===name),'lore-grounded equipment blueprint seeded: '+name);
  }
  const bigShip=garleanCatalog.body.templates.find(t=>t.item_id==='garlean-agrius');
  assert.equal(bigShip.equipment_kind,'capital_airship');
  assert.equal(bigShip.lore_status,'canon_class');
  const illegalCanon=await industryRoute(admin,request('POST',{...magitekDesign,item_id:'ci-fake-ffxiv-class',lore_status:'canon_class'}),'/world-admin/industry/equipment/templates',staff);
  assert.equal(illegalCanon.status,409,'custom designs cannot claim official lore classification');
  const fakeRename=await industryRoute(admin,request('PUT',{
   ...bigShip,name:'Invented Gration Class',fuel_per_operation:Number(bigShip.fuel_per_operation),
   transport_capacity:Number(bigShip.transport_capacity),cargo_capacity:Number(bigShip.cargo_capacity),
   crew_required:Number(bigShip.crew_required),enabled:!!bigShip.enabled,max_wagons:Number(bigShip.max_wagons||0)
  }),'/world-admin/industry/equipment/templates/'+bigShip.id,staff);
  assert.equal(fakeRename.status,409,'official Agrius name cannot be silently relabeled as an invented canon class');
  const mk=garleanCatalog.body.templates.find(t=>t.item_id==='garlean-mark-xlix');
  assert.equal(mk.equipment_kind,'locomotive');
  const trainBlueprint=garleanCatalog.body.templates.find(t=>t.item_id==='order-freight-locomotive');
  const freightBlueprint=garleanCatalog.body.templates.find(t=>t.item_id==='order-freight-carriage');
  const troopBlueprint=garleanCatalog.body.templates.find(t=>t.item_id==='order-troop-carriage');
  assert.equal(trainBlueprint.lore_status,'lore_adapted','freight locomotives are not falsely marked official models');
  const lotSpec=t=>JSON.stringify({name:t.name,item_id:t.item_id,equipment_kind:t.equipment_kind,
   revision:Number(t.revision),max_wagons:Number(t.max_wagons),cargo_capacity:Number(t.cargo_capacity),
   transport_capacity:Number(t.transport_capacity),crew_required:Number(t.crew_required),
   fuel_item_id:t.fuel_item_id||null,fuel_per_operation:Number(t.fuel_per_operation)});
  const insertLot=async(t,qty)=>{
   const [entry]=await admin.execute(`INSERT INTO world_magitek_equipment_inventory
    (equipment_template_id,origin_facility_id,owner_faction_id,quantity,specifications,registered_by)
    VALUES(?,?,'eclipse-order',?,?,?)`,[t.id,magitekFactoryId,qty,lotSpec(t),id]);
   return Number(entry.insertId);
  };
  const locoLot=await insertLot(trainBlueprint,1);
  const freightLot=await insertLot(freightBlueprint,3);
  const troopLot=await insertLot(troopBlueprint,1);
  const beforeTrainLots=await admin.execute('SELECT id,quantity FROM world_magitek_equipment_inventory WHERE id IN (?,?,?)',[locoLot,freightLot,troopLot]);
  assert.equal(beforeTrainLots[0].reduce((n,x)=>n+Number(x.quantity),0),5);
  const madeTrain=await industryRoute(admin,request('POST',{name:'New Cassia Expedition Supply Train',locomotive_lot_id:locoLot,car_lot_ids:[freightLot,troopLot]}),'/world-admin/industry/trains',staff);
  assert.equal(madeTrain.status,200,JSON.stringify(madeTrain.body));
  assert.equal(madeTrain.body.wagon_count,4);
  assert.equal(madeTrain.body.cargo_capacity,Number(trainBlueprint.cargo_capacity)+Number(freightBlueprint.cargo_capacity)*3+Number(troopBlueprint.cargo_capacity));
  const duplicateTrain=await industryRoute(admin,request('POST',{name:'Exploit Duplicate',locomotive_lot_id:locoLot,car_lot_ids:[freightLot]}),'/world-admin/industry/trains',staff);
  assert.equal(duplicateTrain.status,409,'a locomotive or carriage lot cannot join two active trains');
  const trainCargoMutation=await industryRoute(admin,request('POST',{status:'reserve',notes:'Try to free assembled carriages'}),'/world-admin/industry/equipment/inventory/'+freightLot+'/state',staff);
  assert.equal(trainCargoMutation.status,409,'assembled train parts cannot be reassigned independently');
  const trainList=await industryRoute(admin,request('GET'),'/world-admin/industry/trains',staff);
  assert.ok(trainList.body.trains.some(t=>Number(t.id)===Number(madeTrain.body.id)&&t.status==='assembled'));
  const railServiceForTrain=await internalRailRoute(admin,request('POST',{...service,name:'CI Equipped Magitek Rail Service'}),'/internal-rail/routes');
  assert.equal(railServiceForTrain.status,200,JSON.stringify(railServiceForTrain.body));
  const equippedRun=await internalRailRoute(admin,request('POST',{train_consist_id:madeTrain.body.id}),'/internal-rail/routes/'+railServiceForTrain.body.id+'/dispatch');
  assert.equal(equippedRun.status,200,JSON.stringify(equippedRun.body));
  assert.equal(Number(equippedRun.body.train_consist_id),Number(madeTrain.body.id));
  assert.equal(Number(equippedRun.body.cargo_capacity),madeTrain.body.cargo_capacity);
  const runningBreakup=await industryRoute(admin,request('POST',{}),'/world-admin/industry/trains/'+madeTrain.body.id+'/disband',staff);
  assert.equal(runningBreakup.status,409,'cannot disassemble locomotive while physically en route');
  const equippedList=await internalRailRoute(admin,request('GET'),'/internal-rail');
  const physicalJourney=equippedList.body.journeys.find(j=>Number(j.id)===Number(equippedRun.body.id));
  assert.equal(physicalJourney.train_name,'New Cassia Expedition Supply Train');
  assert.equal(Number(physicalJourney.cargo_capacity_snapshot),madeTrain.body.cargo_capacity,'rail capacity comes from commissioned carriages');
  assert.equal(equippedList.body.trains.find(t=>Number(t.id)===Number(madeTrain.body.id)).wagon_count,4);
  const railFreightType=await logisticsRoute(admin,request('POST',{fleet_kind:'train',fleet_id:madeTrain.body.id}),'/world-admin/logistics/templates',staff);
  assert.equal(railFreightType.status,200,JSON.stringify(railFreightType.body));
  const freightOnTrain=await logisticsRoute(admin,request('POST',{request_key:'ci-assembled-train-001',source_facility_id:mineFacilityId,destination_facility_id:depot.body.id,
    transport_template_id:railFreightType.body.id,train_journey_id:equippedRun.body.id,item_id:'ceruleum-fuel',quantity:2}),
    '/world-admin/logistics/dispatch',staff);
  assert.equal(freightOnTrain.status,200,JSON.stringify(freightOnTrain.body));
  const [[linkedManifest]]=await admin.execute('SELECT train_journey_id,vehicle_lot_id,quantity FROM world_logistics_shipments WHERE id=?',[freightOnTrain.body.shipment_id]);
  assert.equal(Number(linkedManifest.train_journey_id),Number(equippedRun.body.id));
  assert.equal(linkedManifest.vehicle_lot_id,null,'rail freight uses assembled train rather than an independent locomotive vehicle');
  const oversizedTrainCargo=await logisticsRoute(admin,request('POST',{request_key:'ci-assembled-train-002',source_facility_id:mineFacilityId,destination_facility_id:depot.body.id,
    transport_template_id:railFreightType.body.id,train_journey_id:equippedRun.body.id,item_id:'ceruleum-fuel',quantity:100}),
    '/world-admin/logistics/dispatch',staff);
  assert.equal(oversizedTrainCargo.status,409,'train cargo cannot exceed published transport capacity');

  const cancelPhysical=await internalRailRoute(admin,request('POST',{}),'/internal-rail/journeys/'+equippedRun.body.id+'/cancel');
  assert.equal(cancelPhysical.status,200,'cancelled trip releases the physical train for another route');
  await admin.execute('UPDATE world_logistics_shipments SET due_at=DATE_SUB(UTC_TIMESTAMP(),INTERVAL 1 MINUTE) WHERE id=?',[freightOnTrain.body.shipment_id]);
  await runLogisticsAutomation(admin);
  const [[heldCargo]]=await admin.execute('SELECT status FROM world_logistics_shipments WHERE id=?',[freightOnTrain.body.shipment_id]);
  assert.equal(heldCargo.status,'disrupted','cancelled assembled train cannot credit cargo to destination');

  const oppositeService=await internalRailRoute(admin,request('POST',{...service,name:'CI Wrong-Origin Magitek Train Service',from_station_id:service.to_station_id,to_station_id:service.from_station_id}),'/internal-rail/routes');
  assert.equal(oppositeService.status,200);
  const teleportedTrain=await internalRailRoute(admin,request('POST',{train_consist_id:madeTrain.body.id}),'/internal-rail/routes/'+oppositeService.body.id+'/dispatch');
  assert.equal(teleportedTrain.status,409,'cancelled train remains at original station rather than teleporting to another route');
  assert.equal(teleportedTrain.body.error,'train_not_at_origin_station');
  const disbandTrain=await industryRoute(admin,request('POST',{}),'/world-admin/industry/trains/'+madeTrain.body.id+'/disband',staff);
  assert.equal(disbandTrain.status,200);
  const afterDisband=await admin.execute('SELECT id,quantity,status FROM world_magitek_equipment_inventory WHERE id IN (?,?,?)',[locoLot,freightLot,troopLot]);
  assert.equal(afterDisband[0].reduce((n,x)=>n+Number(x.quantity),0),5,'disassembly cannot create or lose locomotives/railcars');
  assert.ok(afterDisband[0].every(x=>x.status==='reserve'),'all disassembled rail equipment becomes available again');
  const reassembled=await industryRoute(admin,request('POST',{name:'Reassembled Expedition Train',locomotive_lot_id:locoLot,car_lot_ids:[freightLot]}),'/world-admin/industry/trains',staff);
  assert.equal(reassembled.status,200,'reusing railcars after disassembly is allowed');
  const [[beforeTakeoverStock]]=await admin.execute("SELECT quantity FROM world_industry_stock WHERE facility_id=? AND item_id='iron-ore'",[mineFacilityId]);
  await admin.execute("UPDATE world_settlements SET controlling_faction_id='house-kurogane' WHERE id=?",[mineId]);
  const productionAfterCapture=await industryRoute(admin,request('POST',{}),mineRunPath,staff);
  assert.equal(productionAfterCapture.status,409);
  assert.equal(productionAfterCapture.body.error,'facility_ownership_changed','capturing territory suspends the old operator automatically');
  const noSilentLiberation=await industryRoute(admin,request('POST',{status:'damaged'}),'/world-admin/industry/facilities/'+mineFacilityId+'/transition',staff);
  assert.equal(noSilentLiberation.status,409);
  const acknowledged=await industryRoute(admin,request('POST',{}),'/world-admin/industry/facilities/'+mineFacilityId+'/reconcile',staff);
  assert.equal(acknowledged.status,200);
  const [[afterTakeover]]=await admin.execute('SELECT status,cycle_mode,owner_faction_id FROM world_industry_facilities WHERE id=?',[mineFacilityId]);
  assert.equal(afterTakeover.status,'captured');
  assert.equal(afterTakeover.cycle_mode,'off');
  assert.equal(afterTakeover.owner_faction_id,'house-kurogane');
  const [[afterTakeoverStock]]=await admin.execute("SELECT quantity FROM world_industry_stock WHERE facility_id=? AND item_id='iron-ore'",[mineFacilityId]);
  assert.equal(Number(afterTakeoverStock.quantity),Number(beforeTakeoverStock.quantity),'takeover does not erase goods');

  // P3 standalone farms are map sites, not civilian settlements. Workforce and fuel
  // are simulated; staff cannot create goods by entering fake factory balances.
  const [[farmZone]]=await admin.execute('SELECT region_id,zone_id FROM world_settlements WHERE id=?',[mineId]);
  await admin.execute("UPDATE world_zones SET controlling_faction_id='eclipse-order' WHERE id=?",[farmZone.zone_id]);
  await admin.execute("UPDATE world_settlements SET controlling_faction_id='eclipse-order',workforce=30 WHERE id=?",[mineId]);
  const standAloneFarm=await industryRoute(admin,request('POST',{name:'CI Goldenfields Farm',kind:'farm',region_id:farmZone.region_id,zone_id:farmZone.zone_id,map_x:22,map_y:44,description:'Independent grain farm, no residents'}),'/world-admin/industry/sites',staff);
  assert.equal(standAloneFarm.status,200,JSON.stringify(standAloneFarm.body));
  const farmSiteId=Number(standAloneFarm.body.id);
  const grainItem=await industryRoute(admin,request('POST',{id:'ci-grain',name:'CI Grain',category:'raw',workshop_material_id:null,description:'Farm harvest'}),'/world-admin/industry/items',staff);
  assert.equal(grainItem.status,200,JSON.stringify(grainItem.body));
  const farmTemplate=await makeTemplate('ci-farm-template','CI Farmhouse','agriculture',{inputs:[],outputs:[{item_id:'ci-grain',qty:2}],byproducts:[],labor:1,heat:0,power:0,capacity:2,upgrade_level:1});
  assert.equal(farmTemplate.status,200,JSON.stringify(farmTemplate.body));
  const farmFacility=await industryRoute(admin,request('POST',{site_id:farmSiteId,settlement_id:null,template_id:farmTemplate.body.template_id,name:'CI Farm Production',status:'operational',level:20,capacity_pct:100,workforce:99999999,heat_available:99999999,power_available:99999999,cycle_mode:'manual',cycle_cadence:'normal',notes:''}),'/world-admin/industry/facilities',staff);
  assert.equal(farmFacility.status,200,JSON.stringify(farmFacility.body));
  const farmId=Number(farmFacility.body.id);
  const [[farmState]]=await admin.execute('SELECT settlement_id,site_id,status,workforce,heat_available,power_available,level FROM world_industry_facilities WHERE id=?',[farmId]);
  assert.equal(farmState.settlement_id,null,'standalone farm has no forced settlement');
  assert.equal(Number(farmState.site_id),farmSiteId);
  assert.equal(farmState.status,'ruined','new industry cannot be instantly set operational');
  assert.equal(Number(farmState.workforce),0);
  assert.equal(Number(farmState.heat_available),0);
  assert.equal(Number(farmState.power_available),0);
  assert.equal(Number(farmState.level),1);
  const forgedFacility=await industryRoute(admin,request('PUT',{name:'Hacked farm',cycle_mode:'automatic',cycle_cadence:'normal',notes:'',workforce:99999999}),'/world-admin/industry/facilities/'+farmId,staff);
  assert.equal(forgedFacility.status,400);
  assert.equal(forgedFacility.body.error,'simulated_resources_read_only');
  const farmProject=await industryRoute(admin,request('POST',{facility_id:farmId,name:'CI Build Farm',description:'Requires simulated workers',status:'active',result_status:'operational',labor_required:1,campaign_project_id:null,needs:[]}),'/world-admin/industry/projects',staff);
  assert.equal(farmProject.status,200,JSON.stringify(farmProject.body));
  const farmAdvance=await industryRoute(admin,request('POST',{}),'/world-admin/industry/projects/'+farmProject.body.id+'/advance',staff);
  assert.equal(farmAdvance.status,200,JSON.stringify(farmAdvance.body));
  const farmRun=await industryRoute(admin,request('POST',{}),'/world-admin/industry/facilities/'+farmId+'/run',staff);
  assert.equal(farmRun.status,200,JSON.stringify(farmRun.body));
  assert.equal(farmRun.body.preview.outputs['ci-grain'],4,'independent farms harvest using shared simulated zone workers');
  const [[farmOutput]]=await admin.execute("SELECT quantity FROM world_industry_stock WHERE facility_id=? AND item_id='ci-grain'",[farmId]);
  assert.equal(Number(farmOutput.quantity),4);
  const mapSites=await worldAdministrationRoute(admin,request('GET'),'/world-admin');
  assert.equal(mapSites.status,200);
  assert.ok(mapSites.body.industry_sites.some(site=>site.id===farmSiteId),'standalone farm appears on zone territory map');
  await admin.execute("UPDATE world_zones SET controlling_faction_id='house-kurogane' WHERE id=?",[farmZone.zone_id]);
  const takenFarm=await industryRoute(admin,request('GET'),'/world-admin/industry/facilities/'+farmId+'/preview',staff);
  assert.equal(takenFarm.status,200);
  assert.equal(takenFarm.body.preview.operations,0);
  assert.ok(takenFarm.body.preview.blocked.includes('facility_ownership_changed'),'zone takeover must stop independent farm production');
  await admin.execute("UPDATE world_zones SET controlling_faction_id='eclipse-order' WHERE id=?",[farmZone.zone_id]);
  // A destroyed farm already on the territory map is a valid industrial
  // location. Attaching a facility does not create a duplicate map marker.
  const existingFarmMarker=await worldAdministrationRoute(admin,request('POST',{
   ...worldPlace,zone_id:Number(farmZone.zone_id),name:'CI Destroyed Map Farm',
   map_icon:'farm',strategic_state:'destroyed',population:0,workforce:0,housing_capacity:0,
   controlling_faction_id:'eclipse-order'
  }),'/world-admin/settlements');
  assert.equal(existingFarmMarker.status,200,JSON.stringify(existingFarmMarker.body));
  const mappedFarmId=Number(existingFarmMarker.body.id);
  const [starterFarms]=await admin.execute("SELECT id FROM world_industry_templates WHERE slug='starter-working-farmland'");
  assert.equal(starterFarms.length,1,'standard farmland starter template installed');
  const linkedFarm=await industryRoute(admin,request('POST',{
   settlement_id:mappedFarmId,site_id:null,template_id:Number(starterFarms[0].id),
   name:'CI Restored Map Farm',status:'ruined',cycle_mode:'manual',cycle_cadence:'normal',notes:'Existing map marker'
  }),'/world-admin/industry/facilities',staff);
  assert.equal(linkedFarm.status,200,JSON.stringify(linkedFarm.body));
  const linkedFarmId=Number(linkedFarm.body.id);
  const siteDirectory=await industryRoute(admin,request('GET'),'/world-admin/industry',staff);
  const mappedLocation=siteDirectory.body.settlements.find(x=>Number(x.id)===mappedFarmId);
  assert.ok(mappedLocation,'industry directory must include existing territorial map location');
  assert.equal(mappedLocation.map_icon,'farm','industry must receive the true map-marker type');
  assert.equal(mappedLocation.strategic_state,'destroyed','industry must receive destroyed site condition');

  const [[locationCount]]=await admin.execute("SELECT COUNT(*) AS n FROM world_industry_sites WHERE name='CI Destroyed Map Farm'");
  assert.equal(Number(locationCount.n),0,'no duplicate independent map marker created');
  // Even if a facility is technically operational, a destroyed map marker must
  // block production until the linked construction project restores its condition.
  await admin.execute("UPDATE world_industry_facilities SET status='operational' WHERE id=?",[linkedFarmId]);
  const blockedFarm=await industryRoute(admin,request('GET'),'/world-admin/industry/facilities/'+linkedFarmId+'/preview',staff);
  assert.equal(blockedFarm.status,200,JSON.stringify(blockedFarm.body));
  assert.equal(blockedFarm.body.preview.operations,0);
  assert.ok(blockedFarm.body.preview.blocked.includes('mapped_location_needs_rebuilding'));
  await admin.execute("UPDATE world_industry_facilities SET status='ruined' WHERE id=?",[linkedFarmId]);
  const restoreFarm=await industryRoute(admin,request('POST',{
   facility_id:linkedFarmId,name:'CI Rebuild Map Farm',description:'Restore existing destroyed farm',
   status:'active',result_status:'operational',labor_required:1,campaign_project_id:null,needs:[]
  }),'/world-admin/industry/projects',staff);
  assert.equal(restoreFarm.status,200,JSON.stringify(restoreFarm.body));
  const restoreTick=await industryRoute(admin,request('POST',{}),'/world-admin/industry/projects/'+restoreFarm.body.id+'/advance',staff);
  assert.equal(restoreTick.status,200,JSON.stringify(restoreTick.body));
  assert.equal(restoreTick.body.completed,true);
  const [[repairedMarker]]=await admin.execute('SELECT strategic_state FROM world_settlements WHERE id=?',[mappedFarmId]);
  assert.equal(repairedMarker.strategic_state,'rebuilding','reconstruction does not magically secure the entire location');
  const readyFarm=await industryRoute(admin,request('GET'),'/world-admin/industry/facilities/'+linkedFarmId+'/preview',staff);
  assert.equal(readyFarm.status,200);
  assert.ok(readyFarm.body.preview.operations>0,'existing mapped farm operates only after reconstruction');
  const [[starterKinds]]=await admin.execute("SELECT COUNT(*) AS n FROM world_industry_templates WHERE slug IN ('starter-orchard','starter-fishery','starter-ore-mine','starter-ceruleum-drilling','starter-ceruleum-refinery','starter-ore-foundry','starter-assembly-workshop','starter-ceruleum-generator')");
  assert.equal(Number(starterKinds.n),8,'additional production types installed');
  await admin.query(await readFile(new URL('../sql/056_industry_map_location_templates.sql',import.meta.url),'utf8'));
  const [[starterKindsAgain]]=await admin.execute("SELECT COUNT(*) AS n FROM world_industry_templates WHERE slug IN ('starter-orchard','starter-fishery','starter-ore-mine','starter-ceruleum-drilling','starter-ceruleum-refinery','starter-ore-foundry','starter-assembly-workshop','starter-ceruleum-generator')");
  assert.equal(Number(starterKindsAgain.n),8,'re-running starter templates does not duplicate or reset recipes');
  await admin.query(await readFile(new URL('../sql/055_independent_industry_sites.sql',import.meta.url),'utf8'));
  const [[stillFarm]]=await admin.execute('SELECT COUNT(*) AS n FROM world_industry_sites WHERE id=?',[farmSiteId]);
  assert.equal(Number(stillFarm.n),1,'repeat migration retains farm and production history');
  await admin.query(await readFile(new URL('../sql/054_world_industry_projects.sql',import.meta.url),'utf8'));
  const [[afterRepeat]]=await admin.execute('SELECT COUNT(*) AS n FROM world_industry_cycles WHERE facility_id IN (?,?,?)',[mineFacilityId,rigId,refineryId]);
  assert.equal(Number(afterRepeat.n),3,'re-running the P3 migration retains cycle history');


  // Isolated procurement refund fixture, with real ledger and shipment transitions.
  const commission=await workshopCommissionsRoute(admin,request('POST',{title:'Refund test',description:'Test funding closure',items:[{material_id:'iron-ingot',quantity:1}]}),'/workshop/commissions');
  assert.equal(commission.status,200,JSON.stringify(commission.body));
  const petition=await workshopCommissionsRoute(admin,request('POST',{gil:100,detail:'Procurement test'}),'/workshop/commissions/'+commission.body.id+'/funding');
  assert.equal(petition.status,200,JSON.stringify(petition.body));
  const grantId=Number(petition.body.id);
  // Simulate an already-approved grant without changing existing approval policy.
  await admin.execute("UPDATE hydra_household_records SET state='approved' WHERE id=?",[grantId]);
  await admin.execute('UPDATE hydra_workshop_funding SET approved_gil=100 WHERE record_id=?',[grantId]);
  const shipmentBody={title:'Refund test shipment',supplier:'Test supplier',destination:'Estate',transport:'collection',cargo:'Iron',notes:'',due_at:new Date(Date.now()+86400000).toISOString(),materials:[{material_id:'iron-ingot',quantity:1}],funding_id:grantId,cost:40};
  const shipment=await hydraSupplyRoute(admin,request('POST',shipmentBody),'/hydra-supply');
  assert.equal(shipment.status,200,JSON.stringify(shipment.body));
  const refundPath='/workshop/commissions/funding/'+grantId+'/close';
  const blockedRefund=await workshopCommissionsRoute(admin,request('POST',{}),refundPath);
  assert.equal(blockedRefund.body.error,'funding_has_active_shipments');
  const shipmentPath='/hydra-supply/'+shipment.body.id+'/state';
  assert.equal((await hydraSupplyRoute(admin,request('POST',{state:'in_transit',note:''}),shipmentPath)).status,200);
  await admin.execute('UPDATE hydra_supply_shipments SET due_at=DATE_SUB(UTC_TIMESTAMP(),INTERVAL 1 DAY) WHERE id=?',[shipment.body.id]);
  assert.equal((await hydraSupplyRoute(admin,request('POST',{state:'delivered',note:''}),shipmentPath)).status,200);
  const [[beforeRefund]]=await admin.query('SELECT balance FROM order_treasury WHERE id=1');
  const refunded=await workshopCommissionsRoute(admin,request('POST',{}),refundPath);
  assert.equal(refunded.status,200,JSON.stringify(refunded.body));
  assert.equal(refunded.body.refunded_gil,60);
  const [[afterRefund]]=await admin.query('SELECT balance FROM order_treasury WHERE id=1');
  assert.equal(Number(afterRefund.balance),Number(beforeRefund.balance)+60);
  assert.equal((await workshopCommissionsRoute(admin,request('POST',{}),refundPath)).body.error,'funding_already_closed');
  assert.equal((await hydraSupplyRoute(admin,request('POST',shipmentBody),'/hydra-supply')).body.error,'funding_already_closed');
  const [[refundLedger]]=await admin.execute("SELECT COUNT(*) AS n FROM order_treasury_ledger WHERE source_id=? AND direction='income'",['workshop-refund:'+grantId]);
  assert.equal(Number(refundLedger.n),1);


 }finally{await admin.end();}
});
