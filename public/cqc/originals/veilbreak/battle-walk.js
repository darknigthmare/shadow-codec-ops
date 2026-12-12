// Optional illustrated walk cycles for the original VEILBREAK crew.
(function(root) {
  'use strict';
  const stride={
    vb_latch:212,vb_breakwater:218,vb_switchback:218,vb_pale_current:218,vb_blind_ledger:214,vb_redline:218,vb_stillwell:216,vb_rookglass:196,vb_lockstep:208,vb_morrow_6:218
  };
  // The coordinate table is measured on the original PNGs, not an equal grid.
  const atlas={
    "originals/veilbreak/assets/fighters/vb_latch.png":["vb_latch",["originals/veilbreak/assets/walk/vb_latch.png",2172,724,[[23,12,526,697,240.5,0.986],[657,11,246,701,141.4,1.009],[1061,11,552,699,274.3,0.986],[1787,10,201,703,105.1,1.009]]],["originals/veilbreak/assets/walk/vb_latch_between.png",2172,724,[[56,18,377,691,230.3,0.967],[644,10,371,691,160.7,1.022],[1162,20,387,688,214.3,0.967],[1725,10,328,693,182.7,1.022]]]],
    "originals/veilbreak/assets/costumes/vb_latch_extraction.png":["vb_latch",["originals/veilbreak/assets/walk/vb_latch_extraction.png",2172,724,[[27,17,535,698,246.5,0.986],[643,15,280,698,157.3,1.009],[1059,20,547,691,255.5,0.986],[1740,16,262,697,143.5,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_latch_after_contract.webp":["vb_latch",["originals/veilbreak/assets/walk/vb_latch_after_contract.png",2206,713,[[18,13,549,690,253.4,0.986],[683,12,278,692,169.8,1.009],[1125,13,549,690,256.6,0.986],[1885,13,202,691,79.4,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_latch_gala.png":["vb_latch",["originals/veilbreak/assets/walk/vb_latch_gala.png",2172,724,[[6,7,551,705,267.6,0.986],[654,6,267,705,163.3,1.009],[1074,11,541,699,271.5,0.986],[1736,6,297,705,159,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_latch_chassis.png":["vb_latch",["originals/veilbreak/assets/walk/vb_latch_chassis.png",2172,724,[[34,20,528,683,238.5,0.986],[652,14,257,692,146.7,1.009],[1087,20,560,682,259,0.986],[1737,16,283,689,151.7,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_latch_retro.png":["vb_latch",["originals/veilbreak/assets/walk/vb_latch_retro.png",2172,724,[[42,15,517,696,238,0.986],[638,15,281,697,177.4,1.009],[1076,15,568,697,273.3,0.986],[1712,15,331,697,173.6,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_latch_derive.png":["vb_latch",["originals/veilbreak/assets/walk/vb_latch_derive.png",2172,724,[[29,19,568,692,261.7,0.986],[682,17,267,695,141.9,1.009],[1093,25,568,687,264.6,0.986],[1789,18,251,694,118.9,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_latch_revenant.png":["vb_latch",["originals/veilbreak/assets/walk/vb_latch_revenant.png",2206,713,[[34,11,530,692,237.9,0.986],[679,10,260,693,155,1.009],[1109,13,538,690,243.6,0.986],[1791,11,227,692,131.1,1.009]]]],
    "originals/veilbreak/assets/fighters/vb_breakwater.png":["vb_breakwater",["originals/veilbreak/assets/walk/vb_breakwater.png",2206,713,[[20,16,555,688,256.6,0.986],[673,10,293,694,172.6,1.009],[1088,24,595,679,285.1,0.986],[1808,9,259,695,143.5,1.009]]],["originals/veilbreak/assets/walk/vb_breakwater_between.png",2172,724,[[54,38,417,665,223.8,0.967],[626,31,437,670,178.7,1.022],[1168,46,424,655,181.1,0.967],[1702,31,395,669,179.9,1.022]]]],
    "originals/veilbreak/assets/costumes/vb_breakwater_extraction.png":["vb_breakwater",["originals/veilbreak/assets/walk/vb_breakwater_extraction.png",2172,724,[[25,17,568,686,246.9,0.986],[685,14,328,686,172.1,1.009],[1110,19,576,681,265.5,0.986],[1767,18,320,681,154,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_breakwater_after_contract.webp":["vb_breakwater",["originals/veilbreak/assets/walk/vb_breakwater_after_contract.png",2206,713,[[22,14,550,681,242.3,0.986],[647,12,317,684,205.9,1.009],[1098,16,555,680,264.4,0.986],[1827,13,244,683,109.8,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_breakwater_gala.png":["vb_breakwater",["originals/veilbreak/assets/walk/vb_breakwater_gala.png",2201,714,[[17,20,539,679,226.7,0.986],[660,16,279,685,155.5,1.009],[1093,26,583,672,263.3,0.986],[1782,17,306,682,146.4,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_breakwater_chassis.png":["vb_breakwater",["originals/veilbreak/assets/walk/vb_breakwater_chassis.png",2172,724,[[23,12,566,680,251.6,0.986],[627,12,354,680,200.6,1.009],[1050,15,596,676,270.1,0.986],[1701,15,405,676,176.1,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_breakwater_retro.png":["vb_breakwater",["originals/veilbreak/assets/walk/vb_breakwater_retro.png",2175,723,[[21,28,571,682,242.1,0.986],[660,18,307,692,172.4,1.009],[1071,35,565,674,258.7,0.986],[1745,27,339,683,163.4,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_breakwater_derive.png":["vb_breakwater",["originals/veilbreak/assets/walk/vb_breakwater_derive.png",2172,724,[[22,15,552,697,231.9,0.986],[652,10,326,703,179.2,1.009],[1107,22,585,691,252.2,0.986],[1777,13,287,700,147.5,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_breakwater_revenant.png":["vb_breakwater",["originals/veilbreak/assets/walk/vb_breakwater_revenant.png",2172,724,[[25,22,552,684,245,0.986],[674,13,304,695,161.5,1.009],[1089,28,583,678,271.6,0.986],[1776,13,282,695,154.2,1.009]]]],
    "originals/veilbreak/assets/fighters/vb_switchback.png":["vb_switchback",["originals/veilbreak/assets/walk/vb_switchback.png",2172,724,[[23,18,547,688,238.3,0.986],[655,16,255,693,157.8,1.009],[1085,20,546,688,250,0.986],[1787,18,226,691,107.3,1.009]]],["originals/veilbreak/assets/walk/vb_switchback_between.png",2172,724,[[46,16,402,690,219.2,0.967],[634,16,398,690,139.1,1.022],[1153,19,400,687,192.2,0.967],[1715,17,338,689,180.5,1.022]]]],
    "originals/veilbreak/assets/costumes/vb_switchback_extraction.png":["vb_switchback",["originals/veilbreak/assets/walk/vb_switchback_extraction.png",2206,713,[[23,14,525,686,225.7,0.986],[651,11,261,690,162,1.009],[1090,15,557,685,258.4,0.986],[1785,14,264,687,130,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_switchback_after_contract.webp":["vb_switchback",["originals/veilbreak/assets/walk/vb_switchback_after_contract.png",2172,724,[[33,16,527,694,230.1,0.986],[663,14,257,697,140.8,1.009],[1073,16,540,694,244.6,0.986],[1805,18,209,693,90.9,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_switchback_gala.png":["vb_switchback",["originals/veilbreak/assets/walk/vb_switchback_gala.png",2172,724,[[15,11,542,704,238.7,0.986],[633,11,293,705,160,1.009],[1072,18,549,697,260.9,0.986],[1781,11,273,705,118.2,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_switchback_chassis.png":["vb_switchback",["originals/veilbreak/assets/walk/vb_switchback_chassis.png",2185,720,[[25,18,544,675,233,0.986],[595,13,372,681,236.7,1.009],[1101,19,555,674,273.4,0.986],[1717,17,385,676,231.7,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_switchback_retro.png":["vb_switchback",["originals/veilbreak/assets/walk/vb_switchback_retro.png",2172,724,[[25,10,513,686,223.1,0.986],[655,10,270,687,149.5,1.009],[1104,10,511,686,230.4,0.986],[1771,10,273,687,127.1,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_switchback_derive.png":["vb_switchback",["originals/veilbreak/assets/walk/vb_switchback_derive.png",2172,724,[[25,14,516,696,221.6,0.986],[596,13,321,700,203.8,1.009],[1091,17,536,693,245.6,0.986],[1686,15,335,697,200.2,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_switchback_revenant.png":["vb_switchback",["originals/veilbreak/assets/walk/vb_switchback_revenant.png",2172,724,[[27,11,523,699,243,0.986],[692,11,260,699,149.1,1.009],[1126,15,533,694,243.5,0.986],[1798,12,262,695,137,1.009]]]],
    "originals/veilbreak/assets/fighters/vb_pale_current.png":["vb_pale_current",["originals/veilbreak/assets/walk/vb_pale_current.png",2172,724,[[38,9,532,700,231.3,0.986],[661,9,264,701,165.4,1.009],[1087,15,563,694,270.5,0.986],[1821,15,222,695,94.2,1.009]]],["originals/veilbreak/assets/walk/vb_pale_current_between.png",2172,724,[[53,11,410,695,219.3,0.967],[636,10,397,698,163.7,1.022],[1159,14,415,692,208.8,0.967],[1720,13,344,693,193.4,1.022]]]],
    "originals/veilbreak/assets/costumes/vb_pale_current_extraction.png":["vb_pale_current",["originals/veilbreak/assets/walk/vb_pale_current_extraction.png",2172,724,[[19,18,538,688,231.6,0.986],[658,17,281,691,147.3,1.009],[1069,21,560,685,249.6,0.986],[1770,17,233,691,112.8,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_pale_current_after_contract.webp":["vb_pale_current",["originals/veilbreak/assets/walk/vb_pale_current_after_contract.png",2172,724,[[21,9,577,708,266,0.986],[668,4,268,714,163.6,1.009],[1086,9,580,705,273.9,0.986],[1787,5,249,711,133,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_pale_current_gala.png":["vb_pale_current",["originals/veilbreak/assets/walk/vb_pale_current_gala.png",2172,724,[[36,11,548,702,239.9,0.986],[678,9,256,706,152,1.009],[1106,10,528,703,257.8,0.986],[1788,9,268,705,115.8,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_pale_current_chassis.png":["vb_pale_current",["originals/veilbreak/assets/walk/vb_pale_current_chassis.png",2172,724,[[45,11,551,692,240.3,0.986],[672,10,263,694,138.1,1.009],[1076,15,568,689,268.6,0.986],[1782,11,283,693,116.6,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_pale_current_retro.png":["vb_pale_current",["originals/veilbreak/assets/walk/vb_pale_current_retro.png",2172,724,[[63,18,500,688,223.8,0.986],[687,18,216,690,117.4,1.009],[1079,21,495,685,241,0.986],[1754,17,219,690,93.6,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_pale_current_derive.png":["vb_pale_current",["originals/veilbreak/assets/walk/vb_pale_current_derive.png",2206,713,[[36,10,576,691,249.9,0.986],[705,10,270,692,144,1.009],[1116,12,574,689,264.9,0.986],[1840,10,260,692,107.2,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_pale_current_revenant.png":["vb_pale_current",["originals/veilbreak/assets/walk/vb_pale_current_revenant.png",2172,724,[[40,15,522,689,226.8,0.986],[683,14,242,690,145.5,1.009],[1115,19,521,684,239.1,0.986],[1819,15,217,689,97.6,1.009]]]],
    "originals/veilbreak/assets/fighters/vb_blind_ledger.png":["vb_blind_ledger",["originals/veilbreak/assets/walk/vb_blind_ledger.png",2191,718,[[53,15,529,690,222.8,0.986],[683,14,252,691,149.6,1.009],[1111,15,539,689,237.4,0.986],[1746,15,290,690,147.1,1.009]]],["originals/veilbreak/assets/walk/vb_blind_ledger_between.png",2172,724,[[26,12,414,688,235.1,0.967],[585,13,467,687,188.4,1.022],[1125,13,441,687,221.3,0.967],[1701,12,386,689,185.5,1.022]]]],
    "originals/veilbreak/assets/costumes/vb_blind_ledger_extraction.png":["vb_blind_ledger",["originals/veilbreak/assets/walk/vb_blind_ledger_extraction.png",2172,724,[[39,12,552,698,233.7,0.986],[681,7,237,704,126.9,1.009],[1091,15,551,695,245.7,0.986],[1782,11,238,699,99.9,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_blind_ledger_after_contract.webp":["vb_blind_ledger",["originals/veilbreak/assets/walk/vb_blind_ledger_after_contract.png",2172,724,[[18,8,574,700,261.8,0.986],[651,7,291,703,165.9,1.009],[1061,11,587,697,287.9,0.986],[1775,9,244,701,129.1,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_blind_ledger_gala.png":["vb_blind_ledger",["originals/veilbreak/assets/walk/vb_blind_ledger_gala.png",2194,717,[[45,9,543,696,229.7,0.986],[676,10,278,695,165.3,1.009],[1108,11,556,693,255.2,0.986],[1787,12,308,693,151.7,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_blind_ledger_chassis.png":["vb_blind_ledger",["originals/veilbreak/assets/walk/vb_blind_ledger_chassis.png",2206,713,[[63,10,571,692,263.5,0.986],[690,9,254,695,150.1,1.009],[1105,13,539,689,267.8,0.986],[1784,11,307,692,152.5,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_blind_ledger_retro.png":["vb_blind_ledger",["originals/veilbreak/assets/walk/vb_blind_ledger_retro.png",2172,724,[[58,14,513,695,232.9,0.986],[664,14,263,695,150.5,1.009],[1080,14,521,693,257.1,0.986],[1713,14,361,693,178.4,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_blind_ledger_derive.png":["vb_blind_ledger",["originals/veilbreak/assets/walk/vb_blind_ledger_derive.png",2186,719,[[30,16,539,689,238.6,0.986],[665,16,253,689,145.5,1.009],[1086,16,545,689,261.7,0.986],[1771,16,277,689,137.8,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_blind_ledger_revenant.png":["vb_blind_ledger",["originals/veilbreak/assets/walk/vb_blind_ledger_revenant.png",2172,724,[[45,10,524,695,216.1,0.986],[652,10,262,697,159.9,1.009],[1104,12,527,693,242.1,0.986],[1753,10,280,695,143.6,1.009]]]],
    "originals/veilbreak/assets/fighters/vb_redline.png":["vb_redline",["originals/veilbreak/assets/walk/vb_redline.png",2206,713,[[17,12,562,689,250.7,0.986],[655,10,284,691,181.8,1.009],[1083,10,585,691,271.6,0.986],[1814,10,281,691,127.4,1.009]]],["originals/veilbreak/assets/walk/vb_redline_between.png",2203,714,[[40,18,446,676,228.2,0.967],[612,16,426,675,202.9,1.022],[1155,20,457,672,225.4,0.967],[1743,18,379,674,200.9,1.022]]]],
    "originals/veilbreak/assets/costumes/vb_redline_extraction.png":["vb_redline",["originals/veilbreak/assets/walk/vb_redline_extraction.png",2196,716,[[10,16,562,692,244.9,0.986],[669,11,297,696,164.7,1.009],[1076,17,596,688,283.8,0.986],[1830,11,219,696,103.1,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_redline_after_contract.webp":["vb_redline",["originals/veilbreak/assets/walk/vb_redline_after_contract.png",2188,718,[[23,15,552,689,254.7,0.986],[675,13,275,692,161.1,1.009],[1084,22,566,683,282.1,0.986],[1804,15,255,690,123.9,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_redline_gala.png":["vb_redline",["originals/veilbreak/assets/walk/vb_redline_gala.png",2172,724,[[14,12,575,701,253.1,0.986],[679,11,267,701,136.8,1.009],[1065,12,575,700,266.2,0.986],[1729,11,319,700,152,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_redline_chassis.png":["vb_redline",["originals/veilbreak/assets/walk/vb_redline_chassis.png",2206,713,[[34,12,543,684,227.9,0.986],[666,11,283,687,161.3,1.009],[1109,12,554,685,257,0.986],[1806,12,294,685,126.9,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_redline_retro.png":["vb_redline",["originals/veilbreak/assets/walk/vb_redline_retro.png",2148,732,[[12,24,513,684,209.6,0.986],[640,24,268,684,136.2,1.009],[1043,24,527,684,257.2,0.986],[1741,24,254,685,116.7,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_redline_derive.png":["vb_redline",["originals/veilbreak/assets/walk/vb_redline_derive.png",2172,724,[[17,10,553,703,239.7,0.986],[663,8,280,706,157.9,1.009],[1085,11,543,702,257.1,0.986],[1775,10,274,704,135,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_redline_revenant.png":["vb_redline",["originals/veilbreak/assets/walk/vb_redline_revenant.png",2172,724,[[21,8,549,711,240.3,0.986],[636,7,270,713,163.6,1.009],[1031,8,563,714,262.4,0.986],[1732,9,260,710,130.6,1.009]]]],
    "originals/veilbreak/assets/fighters/vb_stillwell.png":["vb_stillwell",["originals/veilbreak/assets/walk/vb_stillwell.png",2172,724,[[25,11,546,698,242.3,0.986],[626,11,291,698,172.7,1.009],[1066,12,541,697,264.2,0.986],[1743,11,269,698,146,1.009]]],["originals/veilbreak/assets/walk/vb_stillwell_between.png",2172,724,[[32,11,437,691,232.6,0.967],[583,11,449,693,186,1.022],[1096,13,470,688,222.1,0.967],[1701,11,383,689,179.1,1.022]]]],
    "originals/veilbreak/assets/costumes/vb_stillwell_extraction.png":["vb_stillwell",["originals/veilbreak/assets/walk/vb_stillwell_extraction.png",2172,724,[[47,8,527,697,226,0.986],[683,5,281,700,156.7,1.009],[1086,7,540,697,252.9,0.986],[1771,6,247,698,128.3,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_stillwell_after_contract.webp":["vb_stillwell",["originals/veilbreak/assets/walk/vb_stillwell_after_contract.png",2172,724,[[37,13,526,700,219.5,0.986],[633,10,288,702,180.1,1.009],[1083,14,534,699,257.1,0.986],[1784,10,230,702,120.4,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_stillwell_gala.png":["vb_stillwell",["originals/veilbreak/assets/walk/vb_stillwell_gala.png",2176,723,[[32,9,563,692,257.5,0.986],[673,9,266,690,149.5,1.009],[1088,9,572,692,260,0.986],[1769,9,298,692,151.4,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_stillwell_chassis.png":["vb_stillwell",["originals/veilbreak/assets/walk/vb_stillwell_chassis.png",2172,724,[[32,13,548,691,236,0.986],[653,12,272,695,170.1,1.009],[1082,14,551,690,264.8,0.986],[1770,13,277,693,142.3,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_stillwell_retro.png":["vb_stillwell",["originals/veilbreak/assets/walk/vb_stillwell_retro.png",2172,724,[[50,20,512,682,226.7,0.986],[684,16,273,686,151.5,1.009],[1110,20,505,681,243.5,0.986],[1746,16,291,687,160.7,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_stillwell_derive.png":["vb_stillwell",["originals/veilbreak/assets/walk/vb_stillwell_derive.png",2204,713,[[32,13,526,686,231.3,0.986],[675,11,284,688,153.3,1.009],[1111,14,546,683,249.3,0.986],[1776,11,306,688,161.2,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_stillwell_revenant.png":["vb_stillwell",["originals/veilbreak/assets/walk/vb_stillwell_revenant.png",2190,718,[[54,13,487,683,195.8,0.986],[663,9,275,689,149.3,1.009],[1128,14,523,682,235.4,0.986],[1795,11,276,687,143.7,1.009]]]],
    "originals/veilbreak/assets/fighters/vb_rookglass.png":["vb_rookglass",["originals/veilbreak/assets/walk/vb_rookglass.png",2172,724,[[26,12,539,696,258.5,0.986],[695,12,273,696,156.7,1.009],[1123,13,487,695,258.3,0.986],[1788,13,252,695,131.1,1.009]]],["originals/veilbreak/assets/walk/vb_rookglass_between.png",2172,724,[[30,19,442,674,234.8,0.967],[617,18,444,673,195.5,1.022],[1129,19,437,676,229.4,0.967],[1694,18,389,677,195.1,1.022]]]],
    "originals/veilbreak/assets/costumes/vb_rookglass_extraction.png":["vb_rookglass",["originals/veilbreak/assets/walk/vb_rookglass_extraction.png",2172,724,[[54,18,499,689,237.2,0.986],[658,17,288,688,170.8,1.009],[1101,18,520,685,273.4,0.986],[1793,16,239,689,116.6,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_rookglass_after_contract.webp":["vb_rookglass",["originals/veilbreak/assets/walk/vb_rookglass_after_contract.png",2206,713,[[20,14,533,684,235.9,0.986],[661,14,253,684,166.4,1.009],[1086,15,544,683,270.3,0.986],[1800,14,231,684,102,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_rookglass_gala.png":["vb_rookglass",["originals/veilbreak/assets/walk/vb_rookglass_gala.png",2191,718,[[28,17,531,680,243.7,0.986],[674,15,265,686,149.7,1.009],[1095,17,510,683,259.8,0.986],[1783,17,285,684,127.8,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_rookglass_chassis.png":["vb_rookglass",["originals/veilbreak/assets/walk/vb_rookglass_chassis.png",2206,713,[[30,9,567,689,256.1,0.986],[684,9,273,688,164.5,1.009],[1123,9,551,689,273.8,0.986],[1846,10,290,687,134.9,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_rookglass_retro.png":["vb_rookglass",["originals/veilbreak/assets/walk/vb_rookglass_retro.png",2172,724,[[40,18,511,697,222.9,0.986],[634,18,281,697,159.1,1.009],[1083,23,519,693,250.3,0.986],[1746,20,241,695,137.6,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_rookglass_derive.png":["vb_rookglass",["originals/veilbreak/assets/walk/vb_rookglass_derive.png",2172,724,[[20,10,548,701,212.5,0.986],[630,11,315,700,174.6,1.009],[1114,17,543,694,233,0.986],[1737,16,322,695,169,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_rookglass_revenant.png":["vb_rookglass",["originals/veilbreak/assets/walk/vb_rookglass_revenant.png",2172,724,[[49,12,523,699,240.5,0.986],[677,11,256,701,160.7,1.009],[1099,11,533,700,256.8,0.986],[1785,11,271,700,135.5,1.009]]]],
    "originals/veilbreak/assets/fighters/vb_lockstep.png":["vb_lockstep",["originals/veilbreak/assets/walk/vb_lockstep.png",2172,724,[[57,9,524,701,250,0.986],[682,9,286,701,178.1,1.009],[1117,10,537,700,260.8,0.986],[1760,9,258,701,141.4,1.009]]],["originals/veilbreak/assets/walk/vb_lockstep_between.png",2172,724,[[79,16,394,689,210.7,0.967],[627,11,412,694,181.3,1.022],[1129,17,424,687,223.3,0.967],[1696,8,395,696,177.3,1.022]]]],
    "originals/veilbreak/assets/costumes/vb_lockstep_extraction.png":["vb_lockstep",["originals/veilbreak/assets/walk/vb_lockstep_extraction.png",2172,724,[[28,16,517,686,236.9,0.986],[666,11,271,692,151,1.009],[1089,18,522,684,246.5,0.986],[1741,13,282,689,143.1,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_lockstep_after_contract.webp":["vb_lockstep",["originals/veilbreak/assets/walk/vb_lockstep_after_contract.png",2172,724,[[32,18,568,692,257.2,0.986],[675,13,296,697,189.5,1.009],[1119,21,549,689,265.7,0.986],[1815,13,260,697,113.4,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_lockstep_gala.png":["vb_lockstep",["originals/veilbreak/assets/walk/vb_lockstep_gala.png",2172,724,[[28,13,534,695,220.3,0.986],[639,11,299,702,178.9,1.009],[1081,15,552,695,263.4,0.986],[1767,12,307,700,148.2,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_lockstep_chassis.png":["vb_lockstep",["originals/veilbreak/assets/walk/vb_lockstep_chassis.png",2172,724,[[15,13,582,687,263.5,0.986],[663,8,264,691,156.3,1.009],[1075,13,554,687,256.7,0.986],[1755,9,287,689,137.2,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_lockstep_retro.png":["vb_lockstep",["originals/veilbreak/assets/walk/vb_lockstep_retro.png",2172,724,[[46,15,527,690,246,0.986],[671,15,297,691,189.1,1.009],[1117,15,526,691,238.9,0.986],[1786,15,253,691,137.2,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_lockstep_derive.png":["vb_lockstep",["originals/veilbreak/assets/walk/vb_lockstep_derive.png",2196,716,[[28,9,539,685,234,0.986],[689,8,286,686,152.4,1.009],[1114,15,569,680,253.3,0.986],[1795,8,283,684,144.7,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_lockstep_revenant.png":["vb_lockstep",["originals/veilbreak/assets/walk/vb_lockstep_revenant.png",2172,724,[[38,18,525,690,240.4,0.986],[674,9,277,701,170.4,1.009],[1110,19,550,690,254.7,0.986],[1771,9,269,700,160.5,1.009]]]],
    "originals/veilbreak/assets/fighters/vb_morrow_6.png":["vb_morrow_6",["originals/veilbreak/assets/walk/vb_morrow_6.png",2172,724,[[27,23,542,679,231.7,0.986],[653,22,269,680,147.5,1.009],[1080,26,531,676,238.2,0.986],[1771,27,218,675,103.6,1.009]]],["originals/veilbreak/assets/walk/vb_morrow_6_between.png",2172,724,[[89,22,380,674,170.9,0.967],[620,20,401,678,161.1,1.022],[1130,27,425,675,190,0.967],[1682,21,351,678,173.4,1.022]]]],
    "originals/veilbreak/assets/costumes/vb_morrow_6_extraction.png":["vb_morrow_6",["originals/veilbreak/assets/walk/vb_morrow_6_extraction.png",2200,715,[[17,11,535,686,233.8,0.986],[646,11,293,688,166.4,1.009],[1079,12,552,685,257,0.986],[1800,10,257,688,107.9,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_morrow_6_after_contract.webp":["vb_morrow_6",["originals/veilbreak/assets/walk/vb_morrow_6_after_contract.png",2172,724,[[7,9,546,700,244.6,0.986],[664,8,268,701,158.1,1.009],[1090,10,563,699,270.7,0.986],[1813,9,228,700,109,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_morrow_6_gala.png":["vb_morrow_6",["originals/veilbreak/assets/walk/vb_morrow_6_gala.png",2172,724,[[17,15,540,690,225.9,0.986],[675,13,278,691,134.3,1.009],[1087,15,560,686,253.9,0.986],[1775,16,274,685,121.6,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_morrow_6_chassis.png":["vb_morrow_6",["originals/veilbreak/assets/walk/vb_morrow_6_chassis.png",2172,724,[[13,20,615,685,253.9,0.986],[670,12,284,697,160.2,1.009],[1085,21,582,688,257.6,0.986],[1800,16,315,692,136.7,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_morrow_6_retro.png":["vb_morrow_6",["originals/veilbreak/assets/walk/vb_morrow_6_retro.png",2172,724,[[44,17,511,683,211.2,0.986],[659,15,266,685,149,1.009],[1074,19,513,682,228.9,0.986],[1700,15,340,685,146.2,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_morrow_6_derive.png":["vb_morrow_6",["originals/veilbreak/assets/walk/vb_morrow_6_derive.png",2172,724,[[22,18,562,678,231.7,0.986],[681,17,272,678,131.9,1.009],[1088,19,564,675,250.3,0.986],[1797,18,257,681,112,1.009]]]],
    "originals/veilbreak/assets/costumes/vb_morrow_6_revenant.png":["vb_morrow_6",["originals/veilbreak/assets/walk/vb_morrow_6_revenant.png",2172,724,[[55,14,539,688,227.9,0.986],[676,11,250,690,141.2,1.009],[1108,20,540,682,236.1,0.986],[1796,14,222,687,97.8,1.009]]]]
  };
  const records=new WeakMap();
  const wrap=value=>value-Math.floor(value);
  const walking=p=>p.state==='walk'&&p.onGround&&p.life>0&&!p.attack&&!p.crouch&&
    !p.block&&!p.cool&&!p.hit&&!p.blockstun;

  // One sample per Pass8 tick. Only actual, voluntary travel counts. A
  // blocked step, push, dash, landing or tag must never play a footfall.
  function advance(state,actors){
    const now=state.frame;
    for(const p of actors){
      const length=stride[p.f.id];
      if(!length)continue;
      let r=records.get(p);
      if(!r||r.frame>now||r.frame<now-1){
        records.set(p,{x:p.x,frame:now,last:-Infinity,motion:null});
        continue;
      }
      if(r.frame===now)continue;
      const delta=p.x-r.x;
      r.x=p.x;r.frame=now;r.motion=null;
      if(state.phase!=='fight'||state.finished||!walking(p)||
          state.teams?.[p.slot]?.assist?.actor===p||Math.abs(delta)<.01||
          Math.abs(delta)>7||p.vx*delta<=0)continue;
      const travel=delta*p.face/length;
      if(now-r.last>12||p.face!==r.face){
        r.distance=travel>0?0:.125;
        r.side=null;
      }
      r.last=now;r.face=p.face;
      r.distance=wrap(r.distance+travel);
      const step=Math.floor(8*r.distance);
      const side=step===0?'near':step===4?'far':null;
      const contact=side&&side!==r.side?side:null;
      if(contact)r.side=contact;
      r.motion=Object.freeze({step,phase:'walk-'+(step+1),frame:now,delta,
        stride:length,distance:r.distance,contact});
    }
  }
  function motion(p){return records.get(p)?.motion??null;}
  async function load(outfits,loadImage){
    const packs=new Map();
    await Promise.all([...new Set(outfits)].map(async sprite=>{
      const record=atlas[sprite];
      if(!record)return;
      const [id,...sheets]=record;
      const loaded=await Promise.all(sheets.map(async ([path,width,height,parts],k)=>{
        let art;
        try{art=await loadImage(path);}catch{return null;}
        const image=art?.image;
        if(image?.naturalWidth!==width||image.naturalHeight!==height)return null;
        const cells=parts.map(([x,y,w,h,sole,ratio],i)=>({
          phase:'walk-'+(1+2*i+k),image,x,y,w,h,sole,ratio,offset:0
        }));
        return {path,cells};
      }));
      const [key,between]=loaded;
      if(!key)return;
      const paths=[key.path];
      if(between)paths.push(between.path);
      const cells=key.cells.flatMap((cell,i)=>[cell,between?.cells[i]||cell]);
      packs.set(sprite,{id,path:key.path,paths,cells,stride:stride[id]});
    }));
    return packs;
  }
  function frame(packs,p,art,still=false){
    if(still||!walking(p))return null;
    const pack=packs.get(art?.path),m=motion(p);
    return m&&pack?.id===p.f.id?pack.cells[m.step]:null;
  }
  root.VeilbreakWalk=Object.freeze({load,advance,motion,frame});
})(globalThis);
