BL=/Applications/Blender.app/Contents/MacOS/Blender; D=$PWD; MD=$D/get/mod
r(){ $BL -b -Y -P spray.py -- $D/cells/$1.png "$2" $MD 2>&1 | grep -E "SRC|DONE|Error|line |rror:" | cut -c1-260 > cells/$1.log; }
case $1 in
a) r 0 '{"kind":"branch","src":{"a":["tree_small_02",["_leaves_a_LOD0","_leaves_b_LOD0","_leaves_c_LOD0"]]},"size":0.42,"n":8,"m":12,"droop":0.2,"hang":0.15}'
 r 12 '{"kind":"branch","seed":9,"src":{"a":["tree_small_02",["_leaves_a_LOD0","_leaves_b_LOD0","_leaves_c_LOD0"]],"b":["island_tree_01",["_leaves_a_LOD0","_leaves_b_LOD0","_leaves_c_LOD0"]]},"size":0.40,"n":8,"m":12,"droop":0.2}'
 r 3 '{"kind":"branch","seed":5,"src":{"b":["island_tree_01",["_leaves_a_LOD0","_leaves_b_LOD0","_leaves_c_LOD0"]]},"size":0.44,"n":8,"m":12,"droop":0.15}'
 r 6 '{"kind":"clump","src":{"g":["grass_medium_01",["_geonodes_mid_a_LOD0","_geonodes_mid_b_LOD0","_geonodes_mid_c_LOD0"]]},"n":9,"size":1.5,"spread":0.5}' ;;
b) r 1 '{"kind":"branch","src":{"a":["jacaranda_tree",["_leaves_c_LOD0","_leaves_d_LOD0","_leaves_e_LOD0"]]},"size":0.62,"n":7,"m":8,"droop":0.25,"hang":0.1}'
 r 2 '{"kind":"branch","seed":4,"src":{"a":["jacaranda_tree",["_leaves_c_LOD0","_leaves_d_LOD0","_leaves_e_LOD0"]],"f":["periwinkle_plant",["_03_LOD0","_04_LOD0"]]},"weights":{"a":1,"f":1.5},"scale":{"f":0.62},"size":0.6,"n":7,"m":11,"from":0.4,"droop":0.2}' ;;
c) r 4 '{"kind":"branch","src":{"a":["othonna_cerarioides",["_f_LOD1","_g_LOD1","_e_LOD1"]]},"size":0.62,"n":7,"m":6,"fan":60,"from":0.15,"bark":[0.12,0.09,0.06]}'
 r 7 '{"kind":"ball","src":{"f":["periwinkle_plant",["_01_LOD0","_02_LOD0","_03_LOD0"]]},"size":0.62,"n":64}'
 r 8 '{"kind":"ball","seed":8,"src":{"f":["periwinkle_plant",["_01_LOD0","_02_LOD0","_03_LOD0"]]},"size":0.72,"n":46}'
 r 9 '{"kind":"clump","src":{"f":["flower_gazania",["_f_LOD0","_g_LOD0"]]},"n":8,"size":1.25,"spread":0.5,"lean":0.3}' ;;
d) r 10 '{"kind":"ball","src":{"s":["shrub_04",["_a_LOD0","_b_LOD0","_c_LOD0","_d_LOD0"]]},"size":0.62,"n":64}'
 r 11 '{"kind":"branch","src":{"p":["pachira_aquatica_01",["_leaves_a","_leaves_b"]]},"root":[0,0,0.95],"up":-1,"size":0.62,"n":6,"m":7,"fan":34,"reach":1.65,"hang":0.9,"from":0.1}'
 r 13 '{"kind":"clump","src":{"g":["grass_bermuda_01",["_medium_a","_medium_c","_medium_d","_medium_e","_medium_f","_seedling_a","_single_a","_small_e"]]},"n":60,"size":1.5,"spread":0.85,"lean":0.3}'
 r 14 '{"kind":"clump","src":{"d":["dandelion_01",["_a_LOD0","_b_LOD0"]],"w":["celandine_01",["_a_LOD0","_c_LOD0","_d_LOD0"]]},"n":6,"size":1.0,"spread":0.6}' ;;
esac
