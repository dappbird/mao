
/**异步事件枚举*/
export const enum E_AsyncEvent {
    /**发送协议 */
    NetSend,
    /**网络失效 */
    NetInactive,
    /**显示加载 (显示/隐藏，标志)*/
    NetLoadingShow,
    /**窗体显示更新 */
    WndUpdate,

    //-----------------------------以下开始非框架必须

    /**鼠标按下 */
    MouseDown,
    /**鼠标移动 */
    MouseMove,
    /**鼠标松开*/
    MouseUp,
    /**窗体打开完毕 */
    WndOpenComplete,
    /**窗体关闭完毕 */
    WndCloseComplete,
    /**舞台大小变化 */
    StageResize,


    /**输入内容变化 */
    EditBoxTextChange,

    /**登入 */
    Login,
    /**登出 */
    Logout,

    SDKPassportLogout,

    /**跨天 */
    CrossDay,
    /**跨周 */
    CrossWeek,
    /**图文混排点击(MyHtml,clickMsg,node) */
    HtmlItemClick,
    /**图文混排创建(MyHtml,name,node) */
    HtmlItemCreate,

    /**预置窗体打开完毕 */
    PrefabUIOpenComplete,


    ///

    /**物品数量变化 */
    ItemNumUpdate,



    /**血量变化 -主角*/
    HpUpdate,
    /**蓝量变化 -主角*/
    ManaUpdate,


    /**装备生成 (id:number, equip:SDData)*/
    Equip_Create,
    /**装备消失 (id:number, equip:SDData)*/
    Equip_Destroy,
    /**数据更新 */
    Equip_Update,
    /**穿上卸下(pos:number, newid:number, oldid:number) */
    Equip_OnOff,

    /**部位等级变化 */
    TrainPosLevelUp,
    /**共鸣变化 */
    TrainResonateUpdate,


    /**活动开启 */
    ActivityOpen,
    /**活动关闭 */
    ActivityClose,
    /**功能开启 */
    FuctionOpen,
    /**功能关闭 */
    FuctionClose,

    /**道具点击 (flag:string, type: E_ItemType, id: number, node: cc.Node)*/
    ITEM_CUSTOM_CLICK,


    //-----------------
    /**需要新战报 */
    BattleReportHaveToUpdate,

    /**战斗资源载入完毕 */
    BattleResLoadComplete,
    /**战斗结束 */
    BattleNodeFightComplete,
    /**战斗数据更新 */
    BattleAttrsUpdate,
    /**数据更新完成 */
    BattleDataUpdated,

    /**战斗-血量变化 */
    BattleActorHpUpdate,
    /**战斗-蓝量变化 */
    BattleActorManaUpdate,
    /**战斗-死亡*/
    BattleActorDead,
    /**战斗-释放*/
    BattleActorDestroy,
    /**释放技能 */
    BattleActorReleaseSkill,
    /**添加技能释放效果 */
    BattleAddSkillEffect,
    /**删除技能释放效果 */
    BattleDestroySkillEffect,
    /**更新技能释放效果 */
    BattleActiveSkillEffect,
    /**更新技能效果持续时间 */
    BattleUpdateSkillEffectEndTime,
    /**有无护盾状态更新*/
    BattleShieldStatusUpdate,
    /**护盾吸收伤害*/
    BattleShieldRecvDmg,
    /**连击 */
    BattleDribble,
    /**闪避 */
    BattleDodge,
    /**格挡 */
    BattleBlock,
    /**暴击 */
    BattleCrit,
    /**随机事件生效 */
    BattleRandomEventActive,
    /**随机事件失效 */
    BattleRandomEventNative,







    /**指定打开主页 */
    GameSceneOpenPage,

    /**更换头像 */
    ChangeHead,

    /**金币飘入顶部控件动效 */
    E_getItemEff,
    /**装备脱下 列表装备还原*/
    Equip_Resume,
    /**装备穿上 列表装备消失*/
    Equip_Hide,

    /** 更新 主线任务列表 */
    updateMissionGrowup,

    /**任务红点检测更新 */
    RedPoint_Mission_Update,

    /**聊天信息 */
    ChatNotify,

}