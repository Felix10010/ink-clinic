# 回旋副手接口

`dist/throw-sidearm.js` 导出 `tickOffhandThrow(world, profile, dt)`，由应用在真实模拟执行的 `world.update(dt)` 后调用。它不改变当前武器、玩家伤害或主手芯片统计。

非当前携带槽若为投掷武器，则寻找射程内、无遮挡的敌人，按此投掷武器独立计算 `loadoutStats`，生成携带 `ownerUID`、`weaponSnapshot`、`critSnapshot` 的回旋弹体。每个 UID 最多一把在飞，冷却独立。返航复用 core 中追踪玩家当前位置、跨掩体回收的逻辑。可选 `world.offhandViewBounds={x,y,w,h}` 进一步限制只对屏内敌人出手。

暂停时模拟时间不推进，不会发射或计冷却；BOSS过场、尸潮坠落/撤离、豆豆对话、死亡、普通NPC交互均不出手。豆豆敌对战斗时仍可正常触发。

`throwMotionStats(weapon, haste)` 将攻速倍率转换成出程与返程速度：`165 / scale^0.25 × haste` 与 `200 / scale^0.2 × haste`，发射冷却仍为武器基础冷却。

主手 core/world 已接入同样规则：投掷冷却不除攻速；主手回旋弹体记录 ownerUID，并按 ownerUID 判断这把武器是否在飞；core 的出程与返程速度读取 `throwMotionStats`。渲染当前投掷武器隐藏时只检查相同 UID，不会被另一把副手投掷武器误隐藏。回旋弹的出程/返程分别按敌人owner计一次命中，避免一个机甲因多个部位同时重叠而反复扣总生命。
