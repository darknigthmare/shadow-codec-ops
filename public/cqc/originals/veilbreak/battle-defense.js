// VEILBREAK defensive poses. Crops are measured once on the native sheets.
(function(root){
  'use strict';
  const phases=['guard','crouch','low-guard','stagger'];
  const atlas={
    "originals/veilbreak/assets/fighters/vb_latch.png":["vb_latch","originals/veilbreak/assets/defense/vb_latch_service.png",2172,724,[[50,9,446,706,223,1],[615,284,361,430,166,0.613],[1143,285,326,428,148.5,0.61],[1649,16,409,697,220.5,0.987]]],
    "originals/veilbreak/assets/costumes/vb_latch_extraction.png":["vb_latch","originals/veilbreak/assets/defense/vb_latch_extraction.png",2172,724,[[51,4,442,712,221.5,1],[560,269,404,446,183,0.627],[1108,267,344,447,163.5,0.629],[1606,6,451,710,236.5,0.997]]],
    "originals/veilbreak/assets/costumes/vb_latch_after_contract.webp":["vb_latch","originals/veilbreak/assets/defense/vb_latch_after_contract.png",2172,724,[[58,3,443,716,221.5,1],[627,274,372,447,155,0.627],[1156,293,314,428,147.5,0.601],[1613,11,483,709,258.5,0.99]]],
    "originals/veilbreak/assets/costumes/vb_latch_gala.png":["vb_latch","originals/veilbreak/assets/defense/vb_latch_gala.png",2172,724,[[63,8,446,711,223.5,1],[616,286,382,433,160,0.609],[1134,295,321,427,149.5,0.601],[1608,8,443,711,221.5,1]]],
    "originals/veilbreak/assets/costumes/vb_latch_chassis.png":["vb_latch","originals/veilbreak/assets/defense/vb_latch_chassis.png",2172,724,[[91,12,425,703,212.5,1],[608,261,387,453,170.5,0.637],[1127,299,374,415,179,0.605],[1578,20,488,695,281,0.989]]],
    "originals/veilbreak/assets/costumes/vb_latch_retro.png":["vb_latch","originals/veilbreak/assets/defense/vb_latch_retro.png",2172,724,[[69,9,443,706,221.5,1],[601,256,374,459,178.5,0.65],[1103,276,354,439,167.5,0.622],[1585,9,474,706,256.5,1]]],
    "originals/veilbreak/assets/costumes/vb_latch_derive.png":["vb_latch","originals/veilbreak/assets/defense/vb_latch_derive.png",2201,714,[[94,5,412,701,205.5,1],[584,275,399,431,174,0.62],[1130,294,352,412,167.5,0.592],[1635,16,442,690,247,0.984]]],
    "originals/veilbreak/assets/costumes/vb_latch_revenant.png":["vb_latch","originals/veilbreak/assets/defense/vb_latch_revenant.png",2172,724,[[89,12,411,703,205.5,1],[588,260,375,456,190.5,0.637],[1100,299,354,417,179.5,0.605],[1608,13,465,702,253,0.999]]],
    "originals/veilbreak/assets/fighters/vb_breakwater.png":["vb_breakwater","originals/veilbreak/assets/defense/vb_breakwater_service.png",2172,724,[[39,8,448,704,224.5,1],[588,257,444,455,209.5,0.65],[1129,257,410,455,196,0.65],[1633,15,500,697,278.5,0.99]]],
    "originals/veilbreak/assets/costumes/vb_breakwater_extraction.png":["vb_breakwater","originals/veilbreak/assets/defense/vb_breakwater_extraction.png",2172,724,[[73,8,458,709,229,1],[612,257,438,461,187.5,0.649],[1148,270,393,447,180.5,0.629],[1643,5,480,712,247,1.004]]],
    "originals/veilbreak/assets/costumes/vb_breakwater_after_contract.webp":["vb_breakwater","originals/veilbreak/assets/defense/vb_breakwater_after_contract.png",2172,724,[[82,14,414,695,208,1],[606,279,406,430,173.5,0.62],[1123,298,360,411,170,0.592],[1618,16,459,693,251.5,0.997]]],
    "originals/veilbreak/assets/costumes/vb_breakwater_gala.png":["vb_breakwater","originals/veilbreak/assets/defense/vb_breakwater_gala.png",2172,724,[[69,19,436,693,218,1],[603,259,408,453,196,0.651],[1122,259,368,453,176.5,0.651],[1610,13,472,699,249,1.005]]],
    "originals/veilbreak/assets/costumes/vb_breakwater_chassis.png":["vb_breakwater","originals/veilbreak/assets/defense/vb_breakwater_chassis.png",2172,724,[[78,21,441,674,220.5,1],[626,263,404,432,185,0.638],[1157,286,362,409,172.5,0.606],[1619,17,486,678,280,1.005]]],
    "originals/veilbreak/assets/costumes/vb_breakwater_retro.png":["vb_breakwater","originals/veilbreak/assets/defense/vb_breakwater_retro.png",2172,724,[[52,21,440,694,220,1],[603,278,419,437,200.5,0.624],[1150,301,373,414,185,0.592],[1638,10,491,705,255,1.005]]],
    "originals/veilbreak/assets/costumes/vb_breakwater_derive.png":["vb_breakwater","originals/veilbreak/assets/defense/vb_breakwater_derive.png",2172,724,[[66,16,440,698,219.5,1],[576,277,459,437,222.5,0.624],[1121,282,419,432,209.5,0.617],[1596,12,514,702,293,1.005]]],
    "originals/veilbreak/assets/costumes/vb_breakwater_revenant.png":["vb_breakwater","originals/veilbreak/assets/defense/vb_breakwater_revenant.png",2172,724,[[54,8,437,707,218.5,1],[582,251,420,463,203.5,0.656],[1130,274,368,441,183.5,0.625],[1620,10,500,704,289.5,0.996]]],
    "originals/veilbreak/assets/fighters/vb_switchback.png":["vb_switchback","originals/veilbreak/assets/defense/vb_switchback_service.png",2172,724,[[79,9,403,707,202,1],[622,302,358,414,151,0.587],[1170,318,336,398,148.5,0.564],[1650,12,461,704,260,0.996]]],
    "originals/veilbreak/assets/costumes/vb_switchback_extraction.png":["vb_switchback","originals/veilbreak/assets/defense/vb_switchback_extraction.png",2172,724,[[63,7,415,707,207.5,1],[632,254,347,460,137,0.654],[1158,263,338,451,142.5,0.641],[1649,14,428,700,230,0.99]]],
    "originals/veilbreak/assets/costumes/vb_switchback_after_contract.webp":["vb_switchback","originals/veilbreak/assets/defense/vb_switchback_after_contract.png",2172,724,[[70,14,427,708,214,1],[634,293,343,428,134.5,0.604],[1138,314,315,407,144,0.574],[1642,11,442,710,238,1.003]]],
    "originals/veilbreak/assets/costumes/vb_switchback_gala.png":["vb_switchback","originals/veilbreak/assets/defense/vb_switchback_gala.png",2172,724,[[95,7,391,713,195.5,1],[615,274,361,445,160.5,0.627],[1163,285,311,434,140,0.611],[1657,11,433,707,237,0.992]]],
    "originals/veilbreak/assets/costumes/vb_switchback_chassis.png":["vb_switchback","originals/veilbreak/assets/defense/vb_switchback_chassis.png",2172,724,[[47,12,441,702,233,1],[581,272,399,443,203,0.626],[1112,305,414,410,215.5,0.594],[1567,19,536,696,327,0.991]]],
    "originals/veilbreak/assets/costumes/vb_switchback_retro.png":["vb_switchback","originals/veilbreak/assets/defense/vb_switchback_retro.png",2138,736,[[63,11,407,711,203,1],[606,264,326,458,151,0.647],[1121,280,326,442,149.5,0.624],[1572,17,461,705,254.5,0.992]]],
    "originals/veilbreak/assets/costumes/vb_switchback_derive.png":["vb_switchback","originals/veilbreak/assets/defense/vb_switchback_derive.png",2172,724,[[58,10,436,702,225,1],[603,289,382,423,208.5,0.605],[1140,290,382,422,212.5,0.604],[1628,16,520,696,310.5,0.991]]],
    "originals/veilbreak/assets/costumes/vb_switchback_revenant.png":["vb_switchback","originals/veilbreak/assets/defense/vb_switchback_revenant.png",2172,724,[[77,7,402,707,201,1],[581,261,431,453,200,0.643],[1150,269,368,445,176,0.632],[1650,12,466,702,267.5,0.993]]],
    "originals/veilbreak/assets/fighters/vb_pale_current.png":["vb_pale_current","originals/veilbreak/assets/defense/vb_pale_current_service.png",2205,713,[[98,15,431,686,215.5,1],[660,282,363,419,145.5,0.612],[1201,290,283,411,120,0.6],[1671,17,449,684,240,0.997]]],
    "originals/veilbreak/assets/costumes/vb_pale_current_extraction.png":["vb_pale_current","originals/veilbreak/assets/defense/vb_pale_current_extraction.png",2172,724,[[81,11,421,708,210.5,1],[604,293,393,426,201.5,0.601],[1138,300,357,419,178,0.591],[1624,10,447,709,232,1.001]]],
    "originals/veilbreak/assets/costumes/vb_pale_current_after_contract.webp":["vb_pale_current","originals/veilbreak/assets/defense/vb_pale_current_after_contract.png",2172,724,[[73,6,441,712,220,1],[631,259,353,459,156,0.641],[1150,291,319,427,155.5,0.609],[1618,12,463,706,251,0.992]]],
    "originals/veilbreak/assets/costumes/vb_pale_current_gala.png":["vb_pale_current","originals/veilbreak/assets/defense/vb_pale_current_gala.png",2172,724,[[89,5,399,712,199.5,1],[621,283,352,435,143.5,0.608],[1148,313,320,404,143,0.576],[1608,12,446,705,254,0.99]]],
    "originals/veilbreak/assets/costumes/vb_pale_current_chassis.png":["vb_pale_current","originals/veilbreak/assets/defense/vb_pale_current_chassis.png",2201,714,[[94,10,418,691,209,1],[642,278,366,423,173.5,0.611],[1194,302,331,399,149.5,0.579],[1694,12,422,690,199.5,0.999]]],
    "originals/veilbreak/assets/costumes/vb_pale_current_retro.png":["vb_pale_current","originals/veilbreak/assets/defense/vb_pale_current_retro.png",2172,724,[[79,13,423,705,211.5,1],[632,274,355,444,157.5,0.623],[1166,303,314,415,147.5,0.591],[1634,8,444,710,233,1.005]]],
    "originals/veilbreak/assets/costumes/vb_pale_current_derive.png":["vb_pale_current","originals/veilbreak/assets/defense/vb_pale_current_derive.png",2172,724,[[81,8,445,708,222,1],[621,276,383,440,162,0.623],[1151,299,347,417,140.5,0.591],[1650,12,425,704,206,0.994]]],
    "originals/veilbreak/assets/costumes/vb_pale_current_revenant.png":["vb_pale_current","originals/veilbreak/assets/defense/vb_pale_current_revenant.png",2172,724,[[98,17,396,696,198,1],[618,281,354,432,158,0.622],[1138,287,312,426,144,0.613],[1579,19,496,694,285,0.997]]],
    "originals/veilbreak/assets/fighters/vb_blind_ledger.png":["vb_blind_ledger","originals/veilbreak/assets/defense/vb_blind_ledger_service.png",2172,724,[[60,16,409,702,211,1],[558,273,430,445,200.5,0.622],[1095,315,382,404,176,0.59],[1613,18,452,700,254.5,0.997]]],
    "originals/veilbreak/assets/costumes/vb_blind_ledger_extraction.png":["vb_blind_ledger","originals/veilbreak/assets/defense/vb_blind_ledger_extraction.png",2206,713,[[51,9,431,693,215.5,1],[580,257,414,444,201.5,0.637],[1148,288,363,413,171.5,0.605],[1674,13,456,688,243.5,0.993]]],
    "originals/veilbreak/assets/costumes/vb_blind_ledger_after_contract.webp":["vb_blind_ledger","originals/veilbreak/assets/defense/vb_blind_ledger_after_contract.png",2204,713,[[72,14,461,692,231,1],[628,277,386,430,181.5,0.62],[1150,287,344,419,169,0.605],[1627,12,471,694,237.5,1.003]]],
    "originals/veilbreak/assets/costumes/vb_blind_ledger_gala.png":["vb_blind_ledger","originals/veilbreak/assets/defense/vb_blind_ledger_gala.png",2172,724,[[82,3,395,717,198,1],[572,279,435,440,194.5,0.616],[1105,295,380,424,188,0.593],[1650,9,439,712,239,0.993]]],
    "originals/veilbreak/assets/costumes/vb_blind_ledger_chassis.png":["vb_blind_ledger","originals/veilbreak/assets/defense/vb_blind_ledger_chassis.png",2172,724,[[23,6,419,711,215,1],[498,274,500,443,247,0.627],[1074,290,487,427,243,0.604],[1648,15,450,703,217,0.989]]],
    "originals/veilbreak/assets/costumes/vb_blind_ledger_retro.png":["vb_blind_ledger","originals/veilbreak/assets/defense/vb_blind_ledger_retro.png",2172,724,[[93,8,409,706,214.5,1],[565,273,435,441,214.5,0.625],[1094,295,414,419,209.5,0.593],[1602,8,450,706,247,1]]],
    "originals/veilbreak/assets/costumes/vb_blind_ledger_derive.png":["vb_blind_ledger","originals/veilbreak/assets/defense/vb_blind_ledger_derive.png",2172,724,[[81,9,403,712,201.5,1],[584,254,447,466,191,0.655],[1125,278,390,442,182,0.623],[1644,11,461,710,260.5,0.997]]],
    "originals/veilbreak/assets/costumes/vb_blind_ledger_revenant.png":["vb_blind_ledger","originals/veilbreak/assets/defense/vb_blind_ledger_revenant.png",2172,724,[[50,14,427,701,224.5,1],[557,267,447,445,208,0.631],[1083,297,390,416,170,0.599],[1614,15,447,699,241.5,0.997]]],
    "originals/veilbreak/assets/fighters/vb_redline.png":["vb_redline","originals/veilbreak/assets/defense/vb_redline_service.png",2172,724,[[76,8,428,710,214,1],[639,252,347,466,145.5,0.659],[1173,270,315,449,141.5,0.635],[1677,13,438,705,227.5,0.993]]],
    "originals/veilbreak/assets/costumes/vb_redline_extraction.png":["vb_redline","originals/veilbreak/assets/defense/vb_redline_extraction.png",2172,724,[[64,7,445,714,222.5,1],[634,264,362,457,139.5,0.634],[1137,300,311,421,139.5,0.602],[1642,14,422,707,211,0.99]]],
    "originals/veilbreak/assets/costumes/vb_redline_after_contract.webp":["vb_redline","originals/veilbreak/assets/defense/vb_redline_after_contract.png",2172,724,[[44,5,451,715,225,1],[579,279,412,440,166,0.612],[1150,313,342,407,147.5,0.58],[1628,15,497,705,264.5,0.986]]],
    "originals/veilbreak/assets/costumes/vb_redline_gala.png":["vb_redline","originals/veilbreak/assets/defense/vb_redline_gala.png",2172,724,[[58,16,454,702,227,1],[626,263,360,455,161.5,0.649],[1151,276,331,442,141.5,0.631],[1625,18,490,700,248,0.997]]],
    "originals/veilbreak/assets/costumes/vb_redline_chassis.png":["vb_redline","originals/veilbreak/assets/defense/vb_redline_chassis.png",2172,724,[[103,11,420,701,210.5,1],[648,288,349,424,163,0.607],[1169,304,316,408,134.5,0.584],[1639,15,420,697,219,0.994]]],
    "originals/veilbreak/assets/costumes/vb_redline_retro.png":["vb_redline","originals/veilbreak/assets/defense/vb_redline_retro.png",2172,724,[[43,14,429,702,214.5,1],[624,249,366,467,159,0.662],[1189,269,308,447,131.5,0.634],[1648,7,477,708,258.5,1.005]]],
    "originals/veilbreak/assets/costumes/vb_redline_derive.png":["vb_redline","originals/veilbreak/assets/defense/vb_redline_derive.png",2172,724,[[58,12,447,702,224,1],[573,271,409,443,195.5,0.632],[1129,290,352,424,182,0.605],[1649,14,433,700,224,0.997]]],
    "originals/veilbreak/assets/costumes/vb_redline_revenant.png":["vb_redline","originals/veilbreak/assets/defense/vb_redline_revenant.png",2172,724,[[56,9,452,704,225.5,1],[618,233,364,480,166.5,0.68],[1163,254,349,459,153.5,0.65],[1641,10,464,704,244,1]]],
    "originals/veilbreak/assets/fighters/vb_stillwell.png":["vb_stillwell","originals/veilbreak/assets/defense/vb_stillwell_service.png",2172,724,[[86,11,418,704,209,1],[632,287,365,428,176.5,0.606],[1134,314,336,401,172,0.574],[1587,14,497,701,279.5,0.996]]],
    "originals/veilbreak/assets/costumes/vb_stillwell_extraction.png":["vb_stillwell","originals/veilbreak/assets/defense/vb_stillwell_extraction.png",2172,724,[[46,2,437,719,219,1],[565,270,411,449,216,0.627],[1116,279,369,440,202.5,0.614],[1617,6,482,714,260.5,0.993]]],
    "originals/veilbreak/assets/costumes/vb_stillwell_after_contract.webp":["vb_stillwell","originals/veilbreak/assets/defense/vb_stillwell_after_contract.png",2172,724,[[60,14,429,704,214,1],[596,283,391,434,177,0.618],[1143,301,352,415,171,0.591],[1651,17,470,700,256.5,0.994]]],
    "originals/veilbreak/assets/costumes/vb_stillwell_gala.png":["vb_stillwell","originals/veilbreak/assets/defense/vb_stillwell_gala.png",2206,713,[[79,7,437,699,218,1],[655,243,356,463,179,0.659],[1187,268,345,438,180.5,0.627],[1673,3,453,703,237.5,1.005]]],
    "originals/veilbreak/assets/costumes/vb_stillwell_chassis.png":["vb_stillwell","originals/veilbreak/assets/defense/vb_stillwell_chassis.png",2172,724,[[65,10,420,699,210,1],[620,272,391,437,180,0.626],[1165,296,352,413,180,0.594],[1661,15,441,694,235.5,0.993]]],
    "originals/veilbreak/assets/costumes/vb_stillwell_retro.png":["vb_stillwell","originals/veilbreak/assets/defense/vb_stillwell_retro.png",2206,713,[[52,10,406,692,203,1],[617,248,384,454,165.5,0.654],[1170,264,359,438,165,0.631],[1687,6,453,696,236.5,1.005]]],
    "originals/veilbreak/assets/costumes/vb_stillwell_derive.png":["vb_stillwell","originals/veilbreak/assets/defense/vb_stillwell_derive.png",2172,724,[[55,11,486,703,275,1],[595,249,445,463,206,0.66],[1116,265,403,447,206.5,0.638],[1645,15,472,699,246,0.994]]],
    "originals/veilbreak/assets/costumes/vb_stillwell_revenant.png":["vb_stillwell","originals/veilbreak/assets/defense/vb_stillwell_revenant.png",2172,724,[[52,12,440,694,220.5,1],[609,255,393,451,182.5,0.65],[1132,279,370,427,196.5,0.618],[1615,16,502,690,291,0.994]]],
    "originals/veilbreak/assets/fighters/vb_rookglass.png":["vb_rookglass","originals/veilbreak/assets/defense/vb_rookglass_service.png",2172,724,[[79,8,431,708,215.5,1],[614,259,365,456,194,0.633],[1158,299,338,416,159.5,0.601],[1651,10,456,705,235.5,0.996]]],
    "originals/veilbreak/assets/costumes/vb_rookglass_extraction.png":["vb_rookglass","originals/veilbreak/assets/defense/vb_rookglass_extraction.png",2172,724,[[120,8,432,708,216,1],[647,260,395,456,169,0.646],[1138,271,348,445,179.5,0.63],[1613,11,443,704,231.5,0.994]]],
    "originals/veilbreak/assets/costumes/vb_rookglass_after_contract.webp":["vb_rookglass","originals/veilbreak/assets/defense/vb_rookglass_after_contract.png",2172,724,[[79,13,425,700,212.5,1],[608,265,374,449,172.5,0.643],[1128,288,328,426,164.5,0.611],[1586,17,506,696,279,0.994]]],
    "originals/veilbreak/assets/costumes/vb_rookglass_gala.png":["vb_rookglass","originals/veilbreak/assets/defense/vb_rookglass_gala.png",2201,714,[[69,18,412,688,206.5,1],[603,265,358,442,145,0.64],[1139,288,325,418,159,0.608],[1684,14,441,691,233,1.004]]],
    "originals/veilbreak/assets/costumes/vb_rookglass_chassis.png":["vb_rookglass","originals/veilbreak/assets/defense/vb_rookglass_chassis.png",2172,724,[[74,12,420,703,210,1],[609,256,392,459,164.5,0.655],[1155,265,331,450,163,0.642],[1628,16,448,699,237.5,0.994]]],
    "originals/veilbreak/assets/costumes/vb_rookglass_retro.png":["vb_rookglass","originals/veilbreak/assets/defense/vb_rookglass_retro.png",2206,713,[[83,9,419,700,210,1],[619,271,404,438,159.5,0.626],[1150,288,346,421,163,0.602],[1649,10,431,699,220,0.999]]],
    "originals/veilbreak/assets/costumes/vb_rookglass_derive.png":["vb_rookglass","originals/veilbreak/assets/defense/vb_rookglass_derive.png",2172,724,[[32,11,466,702,246,1],[532,279,448,434,266,0.623],[1096,294,399,419,198.5,0.602],[1613,22,543,691,325.5,0.984]]],
    "originals/veilbreak/assets/costumes/vb_rookglass_revenant.png":["vb_rookglass","originals/veilbreak/assets/defense/vb_rookglass_revenant.png",2206,713,[[82,8,413,699,207,1],[636,284,368,423,161,0.607],[1189,292,329,415,152,0.595],[1676,11,447,695,241.5,0.994]]],
    "originals/veilbreak/assets/fighters/vb_lockstep.png":["vb_lockstep","originals/veilbreak/assets/defense/vb_lockstep_service.png",2172,724,[[67,7,423,699,211.5,1],[617,283,366,423,177.5,0.607],[1157,301,348,405,161.5,0.581],[1655,11,438,695,231.5,0.994]]],
    "originals/veilbreak/assets/costumes/vb_lockstep_extraction.png":["vb_lockstep","originals/veilbreak/assets/defense/vb_lockstep_extraction.png",2172,724,[[96,6,415,711,207,1],[613,262,385,457,179,0.643],[1142,263,341,456,165.5,0.642],[1616,8,424,710,213.5,0.999]]],
    "originals/veilbreak/assets/costumes/vb_lockstep_after_contract.webp":["vb_lockstep","originals/veilbreak/assets/defense/vb_lockstep_after_contract.png",2206,713,[[68,12,421,688,210,1],[639,266,368,434,164,0.633],[1202,284,338,416,155.5,0.606],[1700,16,428,684,229,0.994]]],
    "originals/veilbreak/assets/costumes/vb_lockstep_gala.png":["vb_lockstep","originals/veilbreak/assets/defense/vb_lockstep_gala.png",2172,724,[[66,11,430,704,215,1],[624,274,389,440,187.5,0.624],[1158,298,354,416,171.5,0.592],[1643,11,453,703,239.5,0.999]]],
    "originals/veilbreak/assets/costumes/vb_lockstep_chassis.png":["vb_lockstep","originals/veilbreak/assets/defense/vb_lockstep_chassis.png",2172,724,[[116,12,389,696,194.5,1],[613,281,378,428,184.5,0.618],[1144,288,366,421,178,0.608],[1634,20,427,689,239.5,0.99]]],
    "originals/veilbreak/assets/costumes/vb_lockstep_retro.png":["vb_lockstep","originals/veilbreak/assets/defense/vb_lockstep_retro.png",2172,724,[[81,14,417,698,208,1],[602,290,403,421,174.5,0.602],[1139,314,372,397,171,0.57],[1640,12,457,699,235.5,1.001]]],
    "originals/veilbreak/assets/costumes/vb_lockstep_derive.png":["vb_lockstep","originals/veilbreak/assets/defense/vb_lockstep_derive.png",2172,724,[[81,23,422,676,211,1],[580,263,414,437,212.5,0.645],[1142,280,375,420,193,0.62],[1648,22,451,678,246,1.003]]],
    "originals/veilbreak/assets/costumes/vb_lockstep_revenant.png":["vb_lockstep","originals/veilbreak/assets/defense/vb_lockstep_revenant.png",2172,724,[[77,11,403,694,201.5,1],[616,269,372,436,183,0.63],[1146,269,345,436,166,0.63],[1655,15,438,690,231.5,0.994]]],
    "originals/veilbreak/assets/fighters/vb_morrow_6.png":["vb_morrow_6","originals/veilbreak/assets/defense/vb_morrow_6_service.png",2172,724,[[106,19,414,684,207.5,1],[633,274,377,430,148,0.624],[1161,303,340,401,151,0.592],[1611,20,458,683,251,0.999]]],
    "originals/veilbreak/assets/costumes/vb_morrow_6_extraction.png":["vb_morrow_6","originals/veilbreak/assets/defense/vb_morrow_6_extraction.png",2172,724,[[68,10,441,702,220,1],[614,276,380,436,160,0.615],[1163,308,333,404,148.5,0.583],[1640,12,465,700,241,0.997]]],
    "originals/veilbreak/assets/costumes/vb_morrow_6_after_contract.webp":["vb_morrow_6","originals/veilbreak/assets/defense/vb_morrow_6_after_contract.png",2205,713,[[47,11,488,692,243.5,1],[616,259,391,446,195.5,0.643],[1173,283,374,419,182.5,0.611],[1679,13,475,688,238,0.994]]],
    "originals/veilbreak/assets/costumes/vb_morrow_6_gala.png":["vb_morrow_6","originals/veilbreak/assets/defense/vb_morrow_6_gala.png",2172,724,[[81,8,442,710,221.5,1],[623,255,399,463,181.5,0.655],[1154,260,332,457,158.5,0.646],[1604,14,491,704,281,0.992]]],
    "originals/veilbreak/assets/costumes/vb_morrow_6_chassis.png":["vb_morrow_6","originals/veilbreak/assets/defense/vb_morrow_6_chassis.png",2172,724,[[40,10,474,703,237.5,1],[606,249,405,463,165,0.659],[1125,273,362,440,165.5,0.627],[1578,11,548,702,308.5,0.999]]],
    "originals/veilbreak/assets/costumes/vb_morrow_6_retro.png":["vb_morrow_6","originals/veilbreak/assets/defense/vb_morrow_6_retro.png",2206,713,[[61,14,436,684,218,1],[619,243,397,455,172,0.663],[1170,269,335,429,165,0.631],[1670,15,475,683,256.5,0.999]]],
    "originals/veilbreak/assets/costumes/vb_morrow_6_derive.png":["vb_morrow_6","originals/veilbreak/assets/defense/vb_morrow_6_derive.png",2206,713,[[41,13,475,679,237.5,1],[593,244,389,449,197.5,0.658],[1155,279,376,414,192,0.626],[1656,27,507,666,265,0.981]]],
    "originals/veilbreak/assets/costumes/vb_morrow_6_revenant.png":["vb_morrow_6","originals/veilbreak/assets/defense/vb_morrow_6_revenant.png",2172,724,[[87,20,407,685,204,1],[608,276,401,429,178.5,0.624],[1139,302,334,403,165,0.592],[1619,21,457,684,247.5,0.999]]]
  };
  async function load(outfits,loadImage){
    const packs=new Map();
    await Promise.all([...new Set(outfits)].map(async sprite=>{
      if(!Object.hasOwn(atlas,sprite))return;
      const [id,path,width,height,parts]=atlas[sprite];
      let sheet;
      try{sheet=await loadImage(path);}catch{return;}
      const image=sheet?.image;
      if(image?.naturalWidth!==width||image?.naturalHeight!==height)return;
      const cells=parts.map(([x,y,w,h,sole,ratio],i)=>({
        phase:phases[i],image,x,y,w,h,sole,ratio,offset:0,defense:true
      }));
      packs.set(sprite,{id,path,cells});
    }));
    return packs;
  }

  // Static gameplay states remain visible with reduced motion. The renderer
  // passes the standing height even for a crouch. No scale or tilt in combat
  // logic, and no movement inferred from velocity or animation time.
  function frame(packs,p,art,still=false){
    if(!p.onGround||p.life<=0)return null;
    const pack=packs.get(art?.path);
    if(!pack||pack.id!==p.f.id)return null;
    if(p.hit>0)return pack.cells[3];
    if(p.blockstun>0)return pack.cells[p.crouch?2:0];
    // Low-profile actions temporarily reuse the drawn crouch until a
    // dedicated action sheet exists. Other gestures keep their own poses.
    if(p.attack)return p.attack.def?.lowProfile?pack.cells[1]:null;
    if(p.block)return pack.cells[p.crouch?2:0];
    return p.crouch?pack.cells[1]:null;
  }
  root.VeilbreakDefense=Object.freeze({load,frame});
})(globalThis);
