# Bird media license check

Checked 19 Dec 2026, file by file, from `app/src/data/photos.json`, `recordings.json` and
`lookalike-photos.json` (each matched to its file in `app/assets`). Recording licenses were read
off each xeno-canto page by `pipeline/fetch_audio.py` and are kept in
`pipeline/xeno-canto-licenses.json` (checked 20 Nov and 12 Dec). Not re-checked online today.

## Verdict

- **Nothing is NC or ND.** All 338 files are CC0, public domain, CC BY or CC BY-SA, so all are
  fine for a free app and for commercial use, as long as each is credited.
- **Every file on disk has a credit** with author, license and source. No orphans.
- **Promo posts:** CC0/PD and CC BY files are fine with a credit line. CC BY-SA files (most of
  them) are fine in a screenshot or video **with the credit and license in the post**, but if
  you crop, recolor or put text on one of those photos, the edited image has to be shared under
  CC BY-SA too. Safest picks for ads and thumbnails are in "Promo-safe birds" below.

## To fix before launch

1. **Say the photos are edited.** CC BY and BY-SA ask you to note changes. CREDITS.md says the
   audio is trimmed and faded, but nothing says the photos are cropped and resized (the app crops
   every one, and the widget photos are cut down too). Add "cropped and resized" to the photo
   credits line in CREDITS.md and on the Credits screen.
2. **Give a link to each license** (or one line: "CC licenses: creativecommons.org/licenses").
   The Credits screen and share card name the license but don't link to it. CC asks for a link
   "where reasonable"; one line on the Credits screen covers it.
3. **Share card credit** says "Photo: Artist, CC BY-SA 4.0". Fine, but add "via Wikimedia
   Commons" if there's room, so someone can find the original.
4. **Spot-check the 8 "public domain" recordings by G. McGrane** on Commons (listed below). A
   private person releasing to public domain is fine, but these are the only recordings not from
   xeno-canto, so they're worth one look at the Commons page before launch.

## Promo-safe birds (photo and song both CC0, PD or CC BY)

horned-lark, white-eyed-vireo, northern-bobwhite, painted-bunting


Photo-only promo-safe (photo CC0, PD or CC BY): american-goldfinch, eastern-bluebird, red-eyed-vireo, yellow-warbler, eastern-phoebe, barred-owl, eurasian-wren, common-chaffinch, red-bellied-woodpecker, ruby-throated-hummingbird, spotted-towhee, stellers-jay, black-headed-grosbeak, great-tit, dickcissel, common-loon, red-breasted-nuthatch, bewicks-wren, wrentit, horned-lark, yellow-breasted-chat, white-eyed-vireo, purple-martin, northern-bobwhite, sandhill-crane, painted-bunting, northern-parula, bullocks-oriole, lazuli-bunting, marsh-wren, eastern-whip-poor-will, american-barn-owl, common-nighthawk


## Bird photos (`app/assets/birds/*.jpg`, 125)

| File | Artist | License | Promo | Source |
|---|---|---|---|---|
| american-robin.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:American_robin_(71307).jpg) |
| northern-cardinal.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Male_northern_cardinal_in_Central_Park_(52612).jpg) |
| black-capped-chickadee.jpg | Mdf | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Poecile-atricapilla-001.jpg) |
| wood-thrush.jpg | Charles J. Sharp | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Wood_thrush_(Hylocichla_mustelina)_Peten.jpg) |
| song-sparrow.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Song_sparrow_in_Prospect_Park_(93031).jpg) |
| carolina-wren.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Carolina_wren_(14391).jpg) |
| white-throated-sparrow.jpg | Cephas | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Zonotrichia_albicollis_CT1.jpg) |
| hermit-thrush.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Hermit_thrush_(10787).jpg) |
| blue-jay.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Blue_jay_in_PP_(30960).jpg) |
| mourning-dove.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Mourning_dove_perched_(61179).jpg) |
| northern-mockingbird.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Mockingbird_in_Bay_Ridge_(85082).jpg) |
| house-wren.jpg | Paul Danese | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:20250926_house_wren_point_meadows_PD201015.jpg) |
| tufted-titmouse.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Tufted_titmouse_(84917).jpg) |
| american-goldfinch.jpg | Rodney Campbell | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Carduelis_tristis_-Michigan,_USA_-male-8.jpg) |
| red-winged-blackbird.jpg | Chuck Homler, Focus On Wildlife | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Red-Winged_Blackbird.png) |
| eastern-bluebird.jpg | Sandysphotos2009 | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Sialia_sialis_-Michigan,_USA_-pair-8c.jpg) |
| baltimore-oriole.jpg | TonyCastro | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Baltimore_Oriole-_dorsum.jpg) |
| rose-breasted-grosbeak.jpg | John Harrison at https://www.flickr.com/photos/15512543@N04/ | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:RosebreastedGrosbeak08.jpg) |
| red-eyed-vireo.jpg | John Benson from Madison WI | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Vireo_olivaceus_-Madison_-Wisconsin_-USA-8.jpg) |
| eastern-towhee.jpg | Paul Danese | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:20241004_eastern_towhee_pleasant_valley_PD207764.jpg) |
| gray-catbird.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Gray_catbird_(85315).jpg) |
| brown-thrasher.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Brown_thrasher_in_CP_(02147).jpg) |
| western-meadowlark.jpg | Cephas | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Sturnella_neglecta_GNP_02.jpg) |
| swainsons-thrush.jpg | Cephas | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Catharus_ustulatus_Clbrg_01.jpg) |
| veery.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Veery_in_CP_(43277).jpg) |
| ovenbird.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Ovenbird_(90497).jpg) |
| yellow-warbler.jpg | Paul Asman and Jill Lenoble | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Dendroica_petechia_2446949099_(cropped).jpg) |
| common-yellowthroat.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Common_yellowthroat_in_PP_(14155).jpg) |
| indigo-bunting.jpg | Dan Pancamo | CC BY-SA 2.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Indigo_Bunting_by_Dan_Pancamo_4.jpg) |
| chipping-sparrow.jpg | Mdf, Edited by Fir0002 | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Spizella-passerina-015_edit.jpg) |
| dark-eyed-junco.jpg | Cephas | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Junco_hyemalis_hyemalis_CT1_(cropped).jpg) |
| house-finch.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:House_finch_(33688)2.jpg) |
| eastern-phoebe.jpg | John Benson | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Sayornis_phoebe_-Owen_Conservation_Park,_Madison,_Wisconsin,_USA-8.jpg) |
| white-crowned-sparrow.jpg | Wolfgang Wander | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:White-crowned-Sparrow.jpg) |
| western-tanager.jpg | http://www.naturespicsonline.com/ | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Western_Tanager_(male).jpg) |
| barred-owl.jpg | Andy Reago & Chrissy McClarren | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Barred_Owl_(33795815188).jpg) |
| european-robin.jpg | Francis C. Franklin | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Erithacus_rubecula_with_cocked_head.jpg) |
| common-blackbird.jpg | Andreas Trepte | CC BY-SA 2.5 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Common_Blackbird.jpg) |
| song-thrush.jpg | Dion Art | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:%D0%9F%D0%B5%D0%B2%D1%87%D0%B8%D0%B9_%D0%B4%D1%80%D0%BE%D0%B7%D0%B4_%D0%BD%D0%B0_%D0%BF%D0%B5%D0%BD%D1%8C%D0%BA%D0%B5_(Turdus_philomelos),_%D0%91%D0%B8%D1%82%D1%86%D0%B5%D0%B2%D1%81%D0%BA%D0%B8%D0%B9_%D0%BB%D0%B5%D1%81.jpg) |
| eurasian-wren.jpg | Alexis Lours | CC BY 4.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Eurasian_wren_2023_12_31_02.jpg) |
| common-chaffinch.jpg | caroline legg | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Male_Chaffinch_-_Fringilla_coelebs.jpg) |
| eurasian-blackcap.jpg | Charles J. Sharp | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Eurasian_blackcap_(Sylvia_atricapilla)_male_Drenthe.jpg) |
| carolina-chickadee.jpg | Dan Pancamo | CC BY-SA 2.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Carolina_Chickadee1_by_Dan_Pancamo.jpg) |
| white-breasted-nuthatch.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:White-breasted_nuthatch_(26471).jpg) |
| downy-woodpecker.jpg | Cephas | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Dryobates_pubescens_UL_03.jpg) |
| red-bellied-woodpecker.jpg | Ken Thomas | Public domain | ✅ free | [Commons](https://commons.wikimedia.org/wiki/File:Red-bellied_Woodpecker-27527.jpg) |
| northern-flicker.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Northern_yellow-shafted_flicker_male_(33737)_(cropped).jpg) |
| cedar-waxwing.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Cedar_waxwing_in_pokeweed_(10132).jpg) |
| american-crow.jpg | Unknown | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Corvus-brachyrhynchos-001.jpg) |
| common-grackle.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Common_grackle_in_PP_(36732).jpg) |
| eastern-meadowlark.jpg | Charles J. Sharp | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Eastern_meadowlark_(Sturnella_magna_mexicana)_Orange_Walk.jpg) |
| scarlet-tanager.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Scarlet_tanager_in_GWC_(50867).jpg) |
| purple-finch.jpg | Cephas | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Carpodacus_purpureus_CT3.jpg) |
| ruby-throated-hummingbird.jpg | jeffreyw | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Archilochus_colubris_-flying_-male-8.jpg) |
| killdeer.jpg | Charles Homler d/b/a FocusOnWildlife | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Killdeer_Heislerville.png) |
| great-horned-owl.jpg | Greg Hume | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Bubo_virginianus_06.jpg) |
| eastern-wood-pewee.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Eastern_wood_pewee_(71095).jpg) |
| eastern-kingbird.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Eastern_kingbird_on_the_hunt_(56948).jpg) |
| spotted-towhee.jpg | Becky Matsubara from El Sobrante, California | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Spotted_Towhee_(32684403303).jpg) |
| stellers-jay.jpg | Noel Reynolds | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Steller%27s_Jay_flagstaff_arizona.jpg) |
| black-headed-grosbeak.jpg | Alan Vernon | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Pheucticus_melanocephalus_-California,_USA-8.jpg) |
| house-sparrow.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:House_sparrow_male_in_Prospect_Park_(53532).jpg) |
| european-starling.jpg | Charles J. Sharp | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Common_starling_(Sturnus_vulgaris)_breeding_male_Marken.jpg) |
| great-tit.jpg | Frank Vassen from Brussels, Belgium | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Great_tit_(Parus_major),_Parc_du_Rouge-Cloitre,_For%C3%AAt_de_Soignes,_Brussels_(26194636951).jpg) |
| eurasian-blue-tit.jpg | Francis Franklin | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Eurasian_blue_tit_Lancashire.jpg) |
| dunnock.jpg | Charles J. Sharp | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Dunnock_(Prunella_modularis)_3.jpg) |
| european-goldfinch.jpg | Giles Laurent | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:072_Wild_European_goldfinch_at_the_Parc_Jura_vaudois_Photo_by_Giles_Laurent.jpg) |
| common-nightingale.jpg | Warrieboy | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Luscinia_megarhynchos_-_Common_nightingale_-_Nachtegaal_(cropped).jpg) |
| eurasian-skylark.jpg | User:Diliff | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Skylark_2,_Lake_District,_England_-_June_2009.jpg) |
| red-headed-woodpecker.jpg | Mdf | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Melanerpes-erythrocephalus-003.jpg) |
| winter-wren.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Winter_wren_in_Prospect_Park_(32249).jpg) |
| black-throated-green-warbler.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Black-throated_green_warbler_in_PP_(14050).jpg) |
| great-crested-flycatcher.jpg | Polinova | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:GreatCrestedFlycatcher.jpg) |
| dickcissel.jpg | ALAN SCHMIERER from southeast AZ, USA | CC0 | ✅ free | [Commons](https://commons.wikimedia.org/wiki/File:927_-_DICKCISSEL_(5-28-2018)_rick_evans_prairie_w_m_a,_hemstead_co,_ar_-01_(3)_(42677954221).jpg) |
| field-sparrow.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Field_sparrow_in_CP_(41484)_(cropped).jpg) |
| fox-sparrow.jpg | Cephas | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Passerella_iliaca_UL_05.jpg) |
| wild-turkey.jpg | Paul Danese | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:20260428_tom_wild_turkey_matthaei_botanical_gardens_PD08952.jpg) |
| common-loon.jpg | John Picken from Chicago, USA | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Gavia_immer_-Minocqua,_Wisconsin,_USA_-swimming-8.jpg) |
| red-breasted-nuthatch.jpg | Becky Matsubara from El Sobrante, California | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Red-breasted_Nuthatch_(48859254972).jpg) |
| ruby-crowned-kinglet.jpg | Cephas | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Regulus_calendula_MP_3.jpg) |
| bewicks-wren.jpg | Minette Layne | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Bewicks_Wren.jpg) |
| wrentit.jpg | Becky Matsubara from Contra Costa County, California | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Wrentit_-_Sobrante_Ridge_Regional_Preserve,_California.jpg) |
| horned-lark.jpg | Stephan Sprinz | CC BY 4.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Horned_lark_(eremophila_alpestris)_01.jpg) |
| hooded-warbler.jpg | Ninahale | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Hooded_Warbler.jpg) |
| pileated-woodpecker.jpg | Joshlaymon | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:PileatedWoodpeckerFeedingonTree,_crop.jpg) |
| mountain-chickadee.jpg | Polinova | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Mountain_Chickadee_Sandia_Mountains.jpg) |
| black-and-white-warbler.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Black-and-white_warbler_in_Prospect_Park_(06193)2.jpg) |
| chestnut-sided-warbler.jpg | Mdf | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Dendroica-pensylvanica-003.jpg) |
| yellow-breasted-chat.jpg | Jim Conrad | Public domain | ✅ free | [Commons](https://commons.wikimedia.org/wiki/File:Yellow-Breasted-Chat-Oregon.jpg) |
| warbling-vireo.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Warbling_vireo_(82141).jpg) |
| white-eyed-vireo.jpg | lwolfartist | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Edit_white-eyed_vireo_blandair_4.20.20_DSC_0224.jpg) |
| black-phoebe.jpg | Charles J. Sharp | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Black_phoebe_(Sayornis_nigricans_aquaticus)_Palopo.jpg) |
| barn-swallow.jpg | Andreas Trepte | CC BY-SA 2.5 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Rauchschwalbe_Hirundo_rustica.jpg) |
| purple-martin.jpg | JJ Cadiz, Cajay | CC BY 3.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:PurpleMartin_cajay.jpg) |
| great-tailed-grackle.jpg | Charles J. Sharp | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Great-tailed_grackle_(Quiscalus_mexicanus_mexicanus)_male_Copan.jpg) |
| california-quail.jpg | Charles J. Sharp | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:California_quail_(Callipepla_californica)_male_Tricao.jpg) |
| northern-bobwhite.jpg | Matt Tillett from Cumberland, MD, USA | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Colinus_virginianus_Chincoteague.jpg) |
| sandhill-crane.jpg | JeffreyGammon | CC BY 4.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Sandhill_Crane_JG.jpg) |
| painted-bunting.jpg | Dakota L. | CC BY 4.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Male_Painted_Bunting_Singing.jpg) |
| american-redstart.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:American_redstart_in_JBWR_(24754).jpg) |
| pine-warbler.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Pine_warbler_(90070).jpg) |
| northern-parula.jpg | ShenandoahNPS | Public domain | ✅ free | [Commons](https://commons.wikimedia.org/wiki/File:2014-05-21_Northern_Parula,_Shenandoah_NP,_Virginia_001200_07.jpg) |
| brown-headed-cowbird.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Brown-headed_cowbird_male_(71126).jpg) |
| orchard-oriole.jpg | Dan Pancamo | CC BY-SA 2.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Orchard_Oriole_by_Dan_Pancamo_1.jpg) |
| bullocks-oriole.jpg | Kevin Cole from Pacific Coast, USA (en:User:Kevinlcole) | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Bullock%27s_Oriole.jpg) |
| lazuli-bunting.jpg | Bettina Arrigoni | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Lazuli_Bunting_(male)_Bob_Rodrigues%27s_Yard_Portal_AZ_2018-05-10_08-10-58_(29961352838).jpg) |
| summer-tanager.jpg | Charles J. Sharp | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Summer_tanager_(Piranga_rubra)_male_Copan_3.jpg) |
| common-raven.jpg | Frank Schulenburg | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Corvus_corax_clarionensis,_Point_Reyes_National_Seashore.jpg) |
| eastern-screech-owl.jpg | Wolfgang Wander | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Eastern_Screech_Owl.jpg) |
| marsh-wren.jpg | USFWS Mountain Prairie | Public domain | ✅ free | [Commons](https://commons.wikimedia.org/wiki/File:Marshwrenusfws.jpg) |
| savannah-sparrow.jpg | Cephas | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Passerculus_sandwichensis_crop.jpg) |
| yellow-bellied-sapsucker.jpg | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Yellow-bellied_sapsucker_in_CP_(40484).jpg) |
| wood-duck.jpg | Chuck Homler d/b/a FocusOnwWildlife | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Wood_Duck_Wissahickon_Creek.png) |
| prothonotary-warbler.jpg | Mdf, edited by Fir0002 | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Protonotaria-citrea-002_edit.jpg) |
| canyon-wren.jpg | Gary L. Clark | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Canyon_Wren.jpg) |
| olive-sided-flycatcher.jpg | Dominic Sherony | CC BY-SA 2.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Olive-sided_Flycatcher.jpg) |
| bobolink.jpg | Paul Danese | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:20250702_adult_male_bobolink_glastonbury_meadows_squre_PD206841.jpg) |
| lark-sparrow.jpg | www.naturespicsonline.com | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:LarkSparrow.jpg) |
| eastern-whip-poor-will.jpg | Mikeschafer.wildlife | CC BY 4.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Eastern_Whip-poor-will_in_Central_Park.jpg) |
| chuck-wills-widow.jpg | DickDaniels (http://theworldbirds.org/) | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Chuck-wills-widow_RWD7.jpg) |
| common-poorwill.jpg | Connor Long | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Common_Poorwill.jpg) |
| american-barn-owl.jpg | USFWS Mountain-Prairie | Public domain | ✅ free | [Commons](https://commons.wikimedia.org/wiki/File:American_Barn_Owl,_Bear_River,_Utah_(9637780911).jpg) |
| northern-saw-whet-owl.jpg | Kameron Perensovich | CC BY-SA 2.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Male_Northern_Saw-whet_Owl_(7364047820).jpg) |
| western-screech-owl.jpg | Randy R. Magnuson | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Western_Screech_Owl.jpg) |
| common-nighthawk.jpg | Andy Reago & Chrissy McClarren | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Common_Nighthawk_(14428313550).jpg) |

## Songs (`app/assets/audio/*.m4a` and `app/assets/sounds/*.caf`, 125 each, same recording)

| File | Recordist | License | Promo | Source |
|---|---|---|---|---|
| american-robin | Doug Hynes | CC BY-SA 4.0 | ⚠️ credit + SA | [XC570791](https://xeno-canto.org/570791) |
| northern-cardinal | steve | CC BY-SA 4.0 | ⚠️ credit + SA | [XC797998](https://xeno-canto.org/797998) |
| black-capped-chickadee | Doug Hynes | CC BY-SA 4.0 | ⚠️ credit + SA | [XC935615](https://xeno-canto.org/935615) |
| wood-thrush | Philip Vanbergen | CC BY-SA 4.0 | ⚠️ credit + SA | [XC364559](https://xeno-canto.org/364559) |
| song-sparrow | Ryan Douglas | CC BY-SA 4.0 | ⚠️ credit + SA | [XC1005250](https://xeno-canto.org/1005250) |
| carolina-wren | Matthias Sirch | CC BY-SA 4.0 | ⚠️ credit + SA | [XC384609](https://xeno-canto.org/384609) |
| white-throated-sparrow | Doug Hynes | CC BY-SA 4.0 | ⚠️ credit + SA | [XC993033](https://xeno-canto.org/993033) |
| hermit-thrush | steve | CC BY-SA 4.0 | ⚠️ credit + SA | [XC801743](https://xeno-canto.org/801743) |
| blue-jay | Doug Hynes | CC BY-SA 4.0 | ⚠️ credit + SA | [XC935610](https://xeno-canto.org/935610) |
| mourning-dove | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC128006](https://xeno-canto.org/128006) |
| northern-mockingbird | steve | CC BY-SA 4.0 | ⚠️ credit + SA | [XC884705](https://xeno-canto.org/884705) |
| house-wren | radrat | CC BY-SA 4.0 | ⚠️ credit + SA | [XC558995](https://xeno-canto.org/558995) |
| tufted-titmouse | steve | CC BY-SA 4.0 | ⚠️ credit + SA | [XC884288](https://xeno-canto.org/884288) |
| american-goldfinch | Jonathon Jongsma | CC BY-SA 4.0 | ⚠️ credit + SA | [XC428425](https://xeno-canto.org/428425) |
| red-winged-blackbird | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC137775](https://xeno-canto.org/137775) |
| eastern-bluebird | Jonathon Jongsma | CC BY-SA 4.0 | ⚠️ credit + SA | [XC179669](https://xeno-canto.org/179669) |
| baltimore-oriole | Jonathon Jongsma | CC BY-SA 4.0 | ⚠️ credit + SA | [XC178046](https://xeno-canto.org/178046) |
| rose-breasted-grosbeak | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC134880](https://xeno-canto.org/134880) |
| red-eyed-vireo | Doug Hynes | CC BY-SA 4.0 | ⚠️ credit + SA | [XC991130](https://xeno-canto.org/991130) |
| eastern-towhee | Jonathon Jongsma | CC BY-SA 4.0 | ⚠️ credit + SA | [XC320489](https://xeno-canto.org/320489) |
| gray-catbird | Jonathon Jongsma | CC BY-SA 4.0 | ⚠️ credit + SA | [XC1001763](https://xeno-canto.org/1001763) |
| brown-thrasher | Jonathon Jongsma | CC BY-SA 4.0 | ⚠️ credit + SA | [XC320485](https://xeno-canto.org/320485) |
| western-meadowlark | Jonathon Jongsma | CC BY-SA 4.0 | ⚠️ credit + SA | [XC254455](https://xeno-canto.org/254455) |
| swainsons-thrush | Doug Hynes | CC BY-SA 4.0 | ⚠️ credit + SA | [XC613535](https://xeno-canto.org/613535) |
| veery | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC138637](https://xeno-canto.org/138637) |
| ovenbird | steve | CC BY-SA 4.0 | ⚠️ credit + SA | [XC797247](https://xeno-canto.org/797247) |
| yellow-warbler | Andres Felipe Espinosa | CC BY-SA 4.0 | ⚠️ credit + SA | [XC688344](https://xeno-canto.org/688344) |
| common-yellowthroat | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC137738](https://xeno-canto.org/137738) |
| indigo-bunting | Matthias Sirch | CC BY-SA 4.0 | ⚠️ credit + SA | [XC384607](https://xeno-canto.org/384607) |
| chipping-sparrow | Jonathon Jongsma | CC BY-SA 4.0 | ⚠️ credit + SA | [XC320440](https://xeno-canto.org/320440) |
| dark-eyed-junco | steve | CC BY-SA 4.0 | ⚠️ credit + SA | [XC797245](https://xeno-canto.org/797245) |
| house-finch | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC124078](https://xeno-canto.org/124078) |
| eastern-phoebe | Jonathon Jongsma | CC BY-SA 4.0 | ⚠️ credit + SA | [XC178126](https://xeno-canto.org/178126) |
| white-crowned-sparrow | radrat | CC BY-SA 4.0 | ⚠️ credit + SA | [XC553412](https://xeno-canto.org/553412) |
| western-tanager | Jonathon Jongsma | CC BY-SA 4.0 | ⚠️ credit + SA | [XC254618](https://xeno-canto.org/254618) |
| barred-owl | Doug Hynes | CC BY-SA 4.0 | ⚠️ credit + SA | [XC715195](https://xeno-canto.org/715195) |
| european-robin | Benoît Van Hecke | CC BY-SA 4.0 | ⚠️ credit + SA | [XC527484](https://xeno-canto.org/527484) |
| common-blackbird | Jochem verweij | CC BY-SA 4.0 | ⚠️ credit + SA | [XC902409](https://xeno-canto.org/902409) |
| song-thrush | Benoît Van Hecke | CC BY-SA 4.0 | ⚠️ credit + SA | [XC527483](https://xeno-canto.org/527483) |
| eurasian-wren | steve | CC BY-SA 4.0 | ⚠️ credit + SA | [XC815472](https://xeno-canto.org/815472) |
| common-chaffinch | Latal | CC BY-SA 4.0 | ⚠️ credit + SA | [XC861317](https://xeno-canto.org/861317) |
| eurasian-blackcap | steve | CC BY-SA 4.0 | ⚠️ credit + SA | [XC815301](https://xeno-canto.org/815301) |
| carolina-chickadee | steve | CC BY-SA 4.0 | ⚠️ credit + SA | [XC870687](https://xeno-canto.org/870687) |
| white-breasted-nuthatch | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC121070](https://xeno-canto.org/121070) |
| downy-woodpecker | Jonathon Jongsma | CC BY-SA 4.0 | ⚠️ credit + SA | [XC320358](https://xeno-canto.org/320358) |
| red-bellied-woodpecker | Ryan Douglas | CC BY-SA 4.0 | ⚠️ credit + SA | [XC872669](https://xeno-canto.org/872669) |
| northern-flicker | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC104536](https://xeno-canto.org/104536) |
| cedar-waxwing | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC142622](https://xeno-canto.org/142622) |
| american-crow | Doug Hynes | CC BY-SA 4.0 | ⚠️ credit + SA | [XC1031083](https://xeno-canto.org/1031083) |
| common-grackle | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC131091](https://xeno-canto.org/131091) |
| eastern-meadowlark | Diana Doyle | CC BY-SA 4.0 | ⚠️ credit + SA | [XC700409](https://xeno-canto.org/700409) |
| scarlet-tanager | steve | CC BY-SA 4.0 | ⚠️ credit + SA | [XC1145165](https://xeno-canto.org/1145165) |
| purple-finch | Doug Hynes | CC BY-SA 4.0 | ⚠️ credit + SA | [XC935606](https://xeno-canto.org/935606) |
| ruby-throated-hummingbird | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC109598](https://xeno-canto.org/109598) |
| killdeer | Doug Hynes | CC BY-SA 4.0 | ⚠️ credit + SA | [XC1032639](https://xeno-canto.org/1032639) |
| great-horned-owl | Michael & Katie LaTour | CC BY-SA 4.0 | ⚠️ credit + SA | [XC450919](https://xeno-canto.org/450919) |
| eastern-wood-pewee | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC136047](https://xeno-canto.org/136047) |
| eastern-kingbird | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC134875](https://xeno-canto.org/134875) |
| spotted-towhee | Diana Doyle | CC BY-SA 4.0 | ⚠️ credit + SA | [XC717736](https://xeno-canto.org/717736) |
| stellers-jay | Ryan Douglas | CC BY-SA 4.0 | ⚠️ credit + SA | [XC1005237](https://xeno-canto.org/1005237) |
| black-headed-grosbeak | Peter Wilton | CC BY-SA 4.0 | ⚠️ credit + SA | [XC544394](https://xeno-canto.org/544394) |
| house-sparrow | Ujjal Kishor De | CC BY-SA 4.0 | ⚠️ credit + SA | [XC1005437](https://xeno-canto.org/1005437) |
| european-starling | Benoît Van Hecke | CC BY-SA 4.0 | ⚠️ credit + SA | [XC527723](https://xeno-canto.org/527723) |
| great-tit | Antti Leukkunen | CC BY-SA 4.0 | ⚠️ credit + SA | [XC975209](https://xeno-canto.org/975209) |
| eurasian-blue-tit | Tanguy Loïs | CC BY-SA 4.0 | ⚠️ credit + SA | [XC894018](https://xeno-canto.org/894018) |
| dunnock | Tim Vochten | CC BY-SA 4.0 | ⚠️ credit + SA | [XC798315](https://xeno-canto.org/798315) |
| european-goldfinch | Sander Pieterse | CC BY-SA 4.0 | ⚠️ credit + SA | [XC101464](https://xeno-canto.org/101464) |
| common-nightingale | Marie-Lan Taÿ Pamart | CC BY-SA 4.0 | ⚠️ credit + SA | [XC473316](https://xeno-canto.org/473316) |
| eurasian-skylark | Jochem verweij | CC BY-SA 4.0 | ⚠️ credit + SA | [XC903764](https://xeno-canto.org/903764) |
| red-headed-woodpecker | Jonathon Jongsma | CC BY-SA 4.0 | ⚠️ credit + SA | [XC254604](https://xeno-canto.org/254604) |
| winter-wren | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC139381](https://xeno-canto.org/139381) |
| black-throated-green-warbler | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC138633](https://xeno-canto.org/138633) |
| great-crested-flycatcher | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC137719](https://xeno-canto.org/137719) |
| dickcissel | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC142656](https://xeno-canto.org/142656) |
| field-sparrow | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC142631](https://xeno-canto.org/142631) |
| fox-sparrow | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC132871](https://xeno-canto.org/132871) |
| wild-turkey | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC136045](https://xeno-canto.org/136045) |
| common-loon | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC139387](https://xeno-canto.org/139387) |
| red-breasted-nuthatch | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC78341](https://xeno-canto.org/78341) |
| ruby-crowned-kinglet | Jonathon Jongsma | CC BY-SA 4.0 | ⚠️ credit + SA | [XC175095](https://xeno-canto.org/175095) |
| bewicks-wren | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC109668](https://xeno-canto.org/109668) |
| wrentit | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC109853](https://xeno-canto.org/109853) |
| horned-lark | Mary Krieger | CC BY 4.0 | ✅ credit | [Commons](https://www.inaturalist.org/sounds/964066) |
| hooded-warbler | Philip Vanbergen | CC BY-SA 4.0 | ⚠️ credit + SA | [XC408866](https://xeno-canto.org/408866) |
| pileated-woodpecker | G. McGrane | Public domain (spot-check) | ✅ free | [Commons](https://commons.wikimedia.org/wiki/File:Pileated_Woodpecker.ogg) |
| mountain-chickadee | Matthias Sirch | CC BY-SA 4.0 | ⚠️ credit + SA | [XC395088](https://xeno-canto.org/395088) |
| black-and-white-warbler | Jonathon Jongsma | CC BY-SA 4.0 | ⚠️ credit + SA | [XC477563](https://xeno-canto.org/477563) |
| chestnut-sided-warbler | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC101586](https://xeno-canto.org/101586) |
| yellow-breasted-chat | Jonathon Jongsma | CC BY-SA 4.0 | ⚠️ credit + SA | [XC254466](https://xeno-canto.org/254466) |
| warbling-vireo | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC102286](https://xeno-canto.org/102286) |
| white-eyed-vireo | G. McGrane | Public domain (spot-check) | ✅ free | [Commons](https://commons.wikimedia.org/wiki/File:White-eyed_Vireo.ogg) |
| black-phoebe | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC109602](https://xeno-canto.org/109602) |
| barn-swallow | Marie-Lan Taÿ Pamart | CC BY-SA 4.0 | ⚠️ credit + SA | [XC474135](https://xeno-canto.org/474135) |
| purple-martin | Mdf | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Progne-subis-001.ogg) |
| great-tailed-grackle | Niels Krabbe | CC BY-SA 4.0 | ⚠️ credit + SA | [XC243016](https://xeno-canto.org/243016) |
| california-quail | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC109825](https://xeno-canto.org/109825) |
| northern-bobwhite | G. McGrane | Public domain (spot-check) | ✅ free | [Commons](https://commons.wikimedia.org/wiki/File:Bobwhite.ogg) |
| sandhill-crane | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC111491](https://xeno-canto.org/111491) |
| painted-bunting | AMANTEDESAURIOS | CC BY 4.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Passerina_ciris_1435567.ogg) |
| american-redstart | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC101592](https://xeno-canto.org/101592) |
| pine-warbler | G. McGrane | Public domain (spot-check) | ✅ free | [Commons](https://commons.wikimedia.org/wiki/File:Pine_Warbler.ogg) |
| northern-parula | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC101589](https://xeno-canto.org/101589) |
| brown-headed-cowbird | G. McGrane | Public domain (spot-check) | ✅ free | [Commons](https://commons.wikimedia.org/wiki/File:Brown-headed_Cowbird.ogg) |
| orchard-oriole | G. McGrane | Public domain (spot-check) | ✅ free | [Commons](https://commons.wikimedia.org/wiki/File:Orchard_Oriole.ogg) |
| bullocks-oriole | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC99574](https://xeno-canto.org/99574) |
| lazuli-bunting | Jonathon Jongsma | CC BY-SA 4.0 | ⚠️ credit + SA | [XC254461](https://xeno-canto.org/254461) |
| summer-tanager | G. McGrane | Public domain (spot-check) | ✅ free | [Commons](https://commons.wikimedia.org/wiki/File:Summer_Tanager.ogg) |
| common-raven | Benjamin Mayer | CC BY-SA 4.0 | ⚠️ credit + SA | [XC488951](https://xeno-canto.org/488951) |
| eastern-screech-owl | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC129257](https://xeno-canto.org/129257) |
| marsh-wren | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC105805](https://xeno-canto.org/105805) |
| savannah-sparrow | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC82760](https://xeno-canto.org/82760) |
| yellow-bellied-sapsucker | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC132869](https://xeno-canto.org/132869) |
| wood-duck | Jonathon Jongsma | CC BY-SA 3.0 | ⚠️ credit + SA | [XC177728](https://xeno-canto.org/177728) |
| prothonotary-warbler | G. McGrane | Public domain (spot-check) | ✅ free | [Commons](https://commons.wikimedia.org/wiki/File:Prothonotary_Warbler.ogg) |
| canyon-wren | Ana Rebeca Martinez Martinez | CC0 | ✅ free | [XC860596](https://xeno-canto.org/860596) |
| olive-sided-flycatcher | Rosa Elena Albornoz | CC0 | ✅ free | [XC935026](https://xeno-canto.org/935026) |
| bobolink | Jonathon Jongsma | CC BY-SA 4.0 | ⚠️ credit + SA | [XC1001758](https://xeno-canto.org/1001758) |
| lark-sparrow | steve | CC BY-SA 4.0 | ⚠️ credit + SA | [XC892364](https://xeno-canto.org/892364) |
| eastern-whip-poor-will | steve | CC BY-SA 4.0 | ⚠️ credit + SA | [XC905500](https://xeno-canto.org/905500) |
| chuck-wills-widow | steve | CC BY-SA 4.0 | ⚠️ credit + SA | [XC1000236](https://xeno-canto.org/1000236) |
| common-poorwill | Jonathon Jongsma | CC BY-SA 4.0 | ⚠️ credit + SA | [XC254485](https://xeno-canto.org/254485) |
| american-barn-owl | Alexandra Liberato | CC BY-SA 4.0 | ⚠️ credit + SA | [XC611957](https://xeno-canto.org/611957) |
| northern-saw-whet-owl | Diana Doyle | CC BY-SA 4.0 | ⚠️ credit + SA | [XC707582](https://xeno-canto.org/707582) |
| western-screech-owl | FR | CC BY-SA 4.0 | ⚠️ credit + SA | [XC429070](https://xeno-canto.org/429070) |
| common-nighthawk | Doug Hynes | CC BY-SA 4.0 | ⚠️ credit + SA | [XC1195486](https://xeno-canto.org/1195486) |

## Lookalike photos (`app/assets/lookalikes/*.jpg`, 88)

| Bird | Artist | License | Promo | Source |
|---|---|---|---|---|
| American Pipit | Kathy & Sam from Beaverton OR, USA | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Anthus_rubescens_-Harney_County,_Oregon,_USA-8.jpg) |
| American Tree Sparrow | Fyn Kynd | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:American_Tree_Sparrow_-_Flickr_-_Fyn_Kynd.jpg) |
| Ash-throated Flycatcher | docentjoyce on Flickr | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Myiarchus_cinerascens.jpg) |
| Bay-breasted Warbler | Mdf | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Dendroica-castanea-001.jpg) |
| Bell's Vireo | Wildreturn | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Bell%27s_Vireo_-_17504639703.jpg) |
| Bewick's Wren | Minette Layne | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Bewicks_Wren.jpg) |
| Black-chinned Hummingbird | lwolfartist | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Black-chinned_hummingbird.jpg) |
| Black-crested Titmouse | Original uploader was Outriggr at en.wikipedia | Public domain | ✅ free | [Commons](https://commons.wikimedia.org/wiki/File:Black-crested_Titmouse.jpg) |
| Black-throated Gray Warbler | Patricia Ware | CC0 | ✅ free | [Commons](https://commons.wikimedia.org/wiki/File:Black-throated_Gray_Warbler,_Anza-Borrego_Desert_State_Park,_California.jpg) |
| Blackburnian Warbler | Charles J. Sharp | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Blackburnian_warbler_(Setophaga_fusca)_male_San_Isidro.jpg) |
| Blackpoll Warbler | Cephas | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Dendroica_striata_MN.jpg) |
| Blue Grosbeak | Dan Pancamo | CC BY-SA 2.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Blue_Grosbeak_by_Dan_Pancamo.jpg) |
| Boat-tailed Grackle | JeffreyGammon | CC BY 4.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Boat_Tailed_Grackle_Male_JG.jpg) |
| Bohemian Waxwing | Tatiana Bulyonkova from Novosibirsk, Russia | CC BY-SA 2.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Bombycilla_garrulus,_Novosibirsk_1.jpg) |
| Brambling | Pierre Dalous | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Pinson_du_nord.jpg) |
| Brown-headed Cowbird | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Brown-headed_cowbird_male_(71126).jpg) |
| Bullock's Oriole | Kevin Cole from Pacific Coast, USA (en:User:Kevinlcole) | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Bullock%27s_Oriole.jpg) |
| Bushtit | Francis C. Franklin | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Aegithalos_caudatus_side-on.jpg) |
| California Scrub-Jay | Becky Matsubara from El Sobrante, California | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:California_Scrub_Jay,_Richmond,_Contra_Costa,_California_(30644196597).jpg) |
| Clay-colored Sparrow | goingslo on Flickr | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Spizella_pallida4_edit.jpg) |
| Cliff Swallow | Ingrid Taylar | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Cliff_Swallow_Builder.jpg) |
| Coal Tit | Alexis Lours | CC BY 4.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Coal_Tit_2026_03_23.jpg) |
| Common Nighthawk | Andy Reago & Chrissy McClarren | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Common_Nighthawk_(14428313550).jpg) |
| Common Raven | Frank Schulenburg | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Corvus_corax_clarionensis,_Point_Reyes_National_Seashore.jpg) |
| Common Redstart | Jerzy Strzelecki | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Phoenicurus_phoenicurus_08(js),_Lodz_(Poland).jpg) |
| Common Starling | Charles J. Sharp | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Common_starling_(Sturnus_vulgaris)_breeding_male_Marken.jpg) |
| Dickcissel | ALAN SCHMIERER from southeast AZ, USA | CC0 | ✅ free | [Commons](https://commons.wikimedia.org/wiki/File:927_-_DICKCISSEL_(5-28-2018)_rick_evans_prairie_w_m_a,_hemstead_co,_ar_-01_(3)_(42677954221).jpg) |
| Double-crested Cormorant | Mdf | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Phalacrocorax-auritus-007.jpg) |
| Eastern Screech Owl | Wolfgang Wander | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Eastern_Screech_Owl.jpg) |
| Eurasian Bullfinch | Francis Franklin | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Bullfinch_male.jpg) |
| Eurasian Collared-Dove | stevem4560 | CC BY 4.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:2022-04-06_Streptopelia_decaocto,_Plovdiv,_Bulgaria_1.jpg) |
| Eurasian Treecreeper | caroline legg | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Eurasian_Treecreeper_-_Certhia_familiaris_(54192274817).jpg) |
| Fish Crow | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Fish_crow_in_Red_Hook_(42712).jpg) |
| Gambel's Quail | Polinova | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Gambel%27s_Quail_Rockhound_State_Park.jpg) |
| Garden Warbler | Biillyboy | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Sylvia_borin_(%C3%96rebro_County).jpg) |
| Golden-crowned Kinglet | Chuck Homler, Focus On Wildlife | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Golden-Crowned_Kinglet_EBFNWR.jpg) |
| Golden-crowned Sparrow | Alejandro Erickson | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Zonotrichia_atricapilla_-British_Columbia,_Canada-8.jpg) |
| Great Blue Heron | DallasPenner | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:GreatBlueHeronInARiver.jpg) |
| Hairy Woodpecker | JerryFriedman | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Picoides_villosus_monticola_male1.jpg) |
| Hooded Merganser | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Hooded_merganser_male_in_Central_Park_(95790).jpg) |
| Hutton's Vireo | Becky Matsubara from El Sobrante, California | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Hutton%27s_Vireo_(43379432594).jpg) |
| Kentucky Warbler | Adam Jackson | CC0 | ✅ free | [Commons](https://commons.wikimedia.org/wiki/File:Kentucky_Warbler_(Geothlypis_formosa)_in_the_United_States.jpg) |
| Lark Bunting | Nick Varvel | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Calamospiza_melanocorys_by_Nick_Varvel.jpg) |
| Lesser Goldfinch | Bettina Arrigoni | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Lesser_Goldfinch_(_Eastern_race)_Kerr_WMA_Kerrville_TX_2018-05-06_12-11-15-2_(42881554344).jpg) |
| Lesser Nighthawk | Chuck Homler, Focus On Wildlife | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Lesser_Nighthawk_Sleeping_SPI.jpg) |
| Lincoln's Sparrow | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Lincoln%27s_sparrow_(14367).jpg) |
| Loggerhead Shrike | JeffreyGammon | CC BY 4.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Shrike_Loggerhead_JG.jpg) |
| Long-billed Thrasher | Bill Bouton from San Luis Obispo, CA, USA | CC BY-SA 2.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Toxostoma_longirostre_-Laguna_Atascosa_National_Wildlife_Refuge,_Texas,_USA-8.jpg) |
| Long-eared Owl | Francesco Veronesi from Italy | CC BY-SA 2.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Long-eared_Owl_-_Kisjuszallas_-_Hungary_S4E0920_(15671750198).jpg) |
| Mallard | This picture was realized by Richard Bartz by using a Canon EF 70-300mm f/4-5.6 IS USM Lens | CC BY-SA 2.5 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Anas_platyrhynchos_male_female_quadrat.jpg) |
| Marsh Tit | Stephan Sprinz | CC BY 4.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Sumpfmeise_im_NSG_Hirschacker_und_Dossenwald_2.jpg) |
| Meadow Pipit | Andreas Trepte | CC BY-SA 2.5 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Wiesenpieper_Meadow_pipit.jpg) |
| Mistle Thrush | Fernando Losada Rodríguez | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Turdus_viscivorus.001_-_Cardiff.jpg) |
| Mountain Chickadee | Polinova | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Mountain_Chickadee_Sandia_Mountains.jpg) |
| Northern Waterthrush | Mikeschafer.wildlife | CC BY 4.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Northern_Waterthrush_at_the_Pool_in_Central_Park,_New_York_City.jpg) |
| Orchard Oriole | Dan Pancamo | CC BY-SA 2.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Orchard_Oriole_by_Dan_Pancamo_1.jpg) |
| Pacific Wren | Eleanor Briccetti | CC BY-SA 2.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Pacific_Wren_-_Vancouver_Is._(6842161146).jpg) |
| Philadelphia Vireo | brian_mcclure0422 | CC BY-SA 2.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Vireo_philadelphicus.jpg) |
| Pyrrhuloxia | Andy Morffew from Itchen Abbas, Hampshire, UK | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Pyrrhuloxia_(34152495333)_(cropped).jpg) |
| Red-breasted Nuthatch | Becky Matsubara from El Sobrante, California | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Red-breasted_Nuthatch_(48859254972).jpg) |
| Red-headed Woodpecker | Mdf | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Melanerpes-erythrocephalus-003.jpg) |
| Red-shouldered Hawk | Andy Morffew from Itchen Abbas, Hampshire, UK | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Red-shouldered_Hawk_(Buteo_lineatus)_-_Blue_Cypress_Lake,_Florida.jpg) |
| Red-throated Loon | Charles J. Sharp | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Red-throated_diver_(Gavia_stellata)_breeding_Rif.jpg) |
| Redwing | Andreas Trepte | CC BY-SA 2.5 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Redwing_Turdus_iliacus.jpg) |
| Ring Ouzel | Paco Gómez | CC BY-SA 2.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Turdus_torquatus,_Spain_1.jpg) |
| Rock Pigeon | william_stephens | CC BY 4.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Columba_livia_(Rock_Dove,_wild),_Duncansby_Head,_Caithness,_Scotland_1.jpg) |
| Rock Wren | Polinova | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:RockWren.jpg) |
| Rough-legged Hawk | Marton Berntsen | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Fjellv%C3%A5k_(Buteo_lagopus)_(Rough-legged_Buzzard)_(Fj%C3%A4llvr%C3%A5k).jpg) |
| Savannah Sparrow | Cephas | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Passerculus_sandwichensis_crop.jpg) |
| Sedge Wren | Andy Reago & Chrissy McClarren | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Sedge_Wren_(31204304001).jpg) |
| Semipalmated Plover | Chuck Homler d/b/a Focus On Wildlife | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Semipalmated_Plover_(Charadrius_semipalmatus)_Heislerville_Wildlife_Management_Area,_New_Jersey,_USA.jpg) |
| Short-eared Owl | Sumeet Moghe | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Short_Eared_Owl_on_the_Ground.jpg) |
| Spotted Owl | Polinova | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Spotted_Owl_Shasta%E2%80%93Trinity_National_Forest.jpg) |
| Summer Tanager | Charles J. Sharp | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Summer_tanager_(Piranga_rubra)_male_Copan_3.jpg) |
| Tennessee Warbler | Cephas | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Leiothlypis_peregrina_Malus_sp_JRVdH_01.jpg) |
| Townsend's Warbler | Chuck Homler d/b/a Focus On Wildlife | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Townsend%27s_warbler_(Setophaga_townsendi)_foraging_in_an_American_Tarwort_(Flourensia_cernua)_in_Picacho_Hills,_Las_Cruces,_New_Mexico,_USA.jpg) |
| Tree Swallow | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Tree_swallow_in_JBWR_(25579).jpg) |
| Varied Thrush | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Varied_thrush_(73976).jpg) |
| Vesper Sparrow | Tim from Ithaca | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Pooecetes_gramineus_-USA-8_(cropped).jpg) |
| Warbling Vireo | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Warbling_vireo_(82141).jpg) |
| Western Bluebird | Blalonde | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Western_bluebird_(male).jpg) |
| Western Screech Owl | Randy R. Magnuson | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Western_Screech_Owl.jpg) |
| Wilson's Warbler | Michael Woodruff from Spokane, Washington, USA | CC BY 2.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Wilsonia_pusilla.jpg) |
| Winter Wren | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Winter_wren_in_Prospect_Park_(32249).jpg) |
| Woodhouse's Scrub Jay | Peter Wallack | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Western_Scrub_Jay,_Santa_Fe.jpg) |
| Yellow-rumped Warbler | Rhododendrites | CC BY-SA 4.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Yellow-rumped_warbler_singing_(41612)_(cropped).jpg) |
| Yellow-throated Vireo | Mdf | CC BY-SA 3.0 | ⚠️ credit + SA | [Commons](https://commons.wikimedia.org/wiki/File:Vireo-flavifrons-001.jpg) |
| Yellow-throated Warbler | Matt Pelikan | CC BY 4.0 | ✅ credit | [Commons](https://commons.wikimedia.org/wiki/File:Setophaga_dominica,_Tisbury,_Martha%27s_Vineyard,_Massachusetts_496646966.jpg) |
