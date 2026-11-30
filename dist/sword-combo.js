// Only ordinary sword grips use this sequence. Special attacks keep their own timing.
export const SWORD_COMBO_WINDOW=.55;
export const SWORD_COMBO_STEPS=[
 {step:1,clip:'sword1',delay:.15,duration:.30,cooldown:.90,damage:1,range:1,knockback:8,hitStop:.018,shake:2},
 {step:2,clip:'sword2',delay:.12,duration:.29,cooldown:.86,damage:1,range:1.03,knockback:10,hitStop:.024,shake:3},
 {step:3,clip:'sword3',delay:.26,duration:.56,cooldown:1.38,damage:1.7,range:1.10,knockback:21,hitStop:.065,shake:7},
];
export const usesSwordCombo=weapon=>weapon?.type==='sword'&&!weapon.specialAttack&&!weapon.specialAnimation&&!weapon.attackAnimation;
export const swordComboKey=weapon=>weapon.uid||weapon.id||weapon.handle+':'+weapon.head;
