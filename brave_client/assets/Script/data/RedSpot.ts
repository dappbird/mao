import { IAsync } from "../api/event/IAsync";
import { SortUtils } from "../api/math/SortUtils";
import { MyImage } from "../api/nodes/MyImage";
import { HashMap } from "../api/struct/HashMap";
import { ITimer } from "../api/timer/ITimer";
import { TimerUtils } from "../api/timer/TimerUtils";
import { MissionUtils } from "../wnds/mission/MissionUtils";
import { E_HandBookStatus } from "./defs/hand_book/E_HandBookStatus";
import { E_LordGlobal } from "./defs/lord/E_LordGlobal";
import { E_MissionGroup } from "./defs/mission/E_MissionGroup";
import { E_MissionType } from "./defs/mission/E_MissionType";
import { E_PetGlobal } from "./defs/pet/E_PetGlobal";
import { E_PetPos } from "./defs/pet/E_PetPos";
import { E_TrainPos } from "./defs/train/E_TrainPos";
import { E_FunctionUnLockId } from "./defs/unlock/E_FunctionUnLockId";
import { CDHandBook } from "./excel/CDHandBook";
import { CDItem } from "./excel/CDItem";
import { CDLordGlobal } from "./excel/CDLordGlobal";
import { CDLordPraySkill } from "./excel/CDLordPraySkill";
import { CDLordPraySkillLv } from "./excel/CDLordPraySkillLv";
import { CDLordTraining } from "./excel/CDLordTraining";
import { CDMission } from "./excel/CDMission";
import { CDMissionMainLine, E_CDMissionMainLine } from "./excel/CDMissionMainLine";
import { CDMissionTrial } from "./excel/CDMissionTrial";
import { CDPet } from "./excel/CDPet";
import { CDPetGlobal } from "./excel/CDPetGlobal";
import { CDPetLv, E_CDPetLv } from "./excel/CDPetLv";
import { CDPetRank, E_CDPetRank } from "./excel/CDPetRank";
import { CDPetWake } from "./excel/CDPetWake";
import { MyServer } from "./MyServer";
import { SDActivity } from "./server/SDActivity";
import { SDFuction } from "./server/SDFuction";
import { SDMission } from "./server/SDMission";
import { SDPet } from "./server/SDPet";
import { SDTalent } from "./server/SDTalent";
import { SDTrain } from "./server/SDTrain";
import { SDTrainTower } from "./server/SDTrialTower";
import { Mail } from "./struct/Mail";
import { Player } from "./struct/Player";

/*红点事件**/
export enum E_RedEvent {
    /**日常任务红点事件 */
    RedPoint_Mission_Update = 'RedPoint_Mission_Update',
    /**主线任务红点事件 */
    RedPoint_GroupTask_Update = 'RedPoint_GroupTask_Update',
    /**成就红点事件 */
    RedPoint_Achievement_Update = 'RedPoint_Achievement_Update',
    /**成就养成红点事件 */
    RedPoint_Achievement_YANGCHENG_Update = 'RedPoint_Achievement_YANGCHENG_Update',
    /**成就资源红点事件 */
    RedPoint_Achievement_ZIYUAN_Update = 'RedPoint_Achievement_ZIYUAN_Update',
    /**成就战斗红点事件 */
    RedPoint_Achievement_BATTLE_Update = 'RedPoint_Achievement_BATTLE_Update',
    /**宠物布阵按钮红点事件 */
    RedPoint_Pet_UpFight_Update = 'RedPoint_Pet_UpFight_Update',
    /**宠物升级按钮红点事件 */
    RedPoint_Pet_levelUp_Update = 'RedPoint_Pet_levelUp_Update',
    /**宠物进化按钮红点事件 */
    RedPoint_Pet_Evolution_Update = 'RedPoint_Pet_Evolution_Update',
    /**宠物觉醒按钮红点事件 */
    RedPoint_Pet_Wake_Update = 'RedPoint_Pet_Wake_Update',
    /**宠物装备按钮红点事件 */
    RedPoint_Pet_Equip_Update = 'RedPoint_Pet_Equip_Update',
    /**天赋入口按钮红点事件 */
    RedPoint_Talent_Update = 'RedPoint_Talent_Update',
    /**训练入口按钮红点事件 */
    RedPoint_Train_Update = 'RedPoint_Train_Update',
    /**祝福入口按钮红点事件 */
    RedPoint_Pray_Update = 'RedPoint_Pray_Update',
    /**签到按钮红点事件 */
    RedPoint_SignIn_Update = 'RedPoint_SignIn_Update',
    /**邮件按钮红点事件 */
    RedPoint_Mail_Update = 'RedPoint_Mail_Update',
    /**试炼塔每日宝箱按钮红点事件 */
    RedPoint_TrialBox_Update = 'RedPoint_TrialBox_Update',
    /**世界BOSS挑战按钮红点事件 */
    RedPoint_WorldBoss_Update = 'RedPoint_WorldBoss_Update',

    /**世界按钮红点事件 */
    RedPoint_World_Update = 'RedPoint_World_Update',
    /**英雄按钮红点事件 */
    RedPoint_Hero_Update = 'RedPoint_Hero_Update',
    /**宠物按钮红点事件 */
    RedPoint_Pet_Update = 'RedPoint_Pet_Update',
    /**图鉴按钮红点事件 */
    RedPoint_Tujian_Update = 'RedPoint_Tujian_Update',
    /**新兵试炼红点事件 */
    RedPoint_NewRecruits_Update = 'RedPoint_NewRecruits_Update',
    /**挂机奖励红点事件 */
    RedPoint_HandUpReward_Update = 'RedPoint_HandUpReward_Update',
    /**在线奖励入口 */
    RedPoint_WndOnLineReward_Update = 'RedPoint_WndOnLineReward_Update',
}

/*红点类型**/
export enum RED_TYPE {
    exclamation,  //有感叹号
    common, //无感叹号
}


/**红点事件 */
export class RedSpot {


    /** 添加红点
     * 
     * @param parent 红点父节点
     * @param event   监听事件
     * @param redType 红点类型
     * @param addListen  是否加入监听
     * @returns 
     */
    public static addRedPoint(
        parent: cc.Node,
        event: Array<E_RedEvent>,
        redType: RED_TYPE,
        addListen?: boolean,
        args?: any,
        offset: cc.Vec2 = cc.v2(0, 0))
        : void {
        let red = parent.getChildByName('red') as MyImage;
        if (!red) {
            let dirX = parent.scaleX > 0 ? 1 : -1;
            let dirY = parent.scaleY > 0 ? 1 : -1;
            const redImgUrl = this.getRedPath(redType);
            red = new MyImage(redImgUrl);
            let redPosX = dirX * parent.width / 2 - 5 + offset.x;
            let redPosY = dirY * parent.height / 2 - 5 + offset.y;
            red.name = 'red';
            red.pos(redPosX, redPosY);
            parent.addChild(red, 100);
        }
        red.active = false;
        if (event.length > 0 && addListen) {
            /**显示条件 */
            let showCondition = Array<boolean>();
            //满足一个条件就显示
            let countShow = function () {
                for (let i = 0; i < event.length; i++) {
                    if (showCondition[i]) {
                        red.visible = true;
                        return;
                    }
                }
                red.visible = false;
            }
            let update = function (eventIdx?: number) {
                IAsync.on(event[eventIdx], red, (isShow: boolean) => {
                    if (showCondition[eventIdx] !== isShow) {
                        showCondition[eventIdx] = isShow;
                        ITimer.callLater(red, countShow);
                    }
                    return true;
                });
            }


            for (let i = 0; i < event.length; i++) {
                //showCondition[i] = this.checkPoint(red, event[i], args);
                update(i);
            }
            countShow();
        } else {
            for (let i = 0; i < event.length; i++) {
                this.checkPoint(red, event[i], args);
            }
        }
    }

    /**
     * 红点资源路径获取
     * @param type 
     */
    private static getRedPath(type: RED_TYPE): string {
        let url = '';
        if (type == RED_TYPE.common) {
            url = 'images/redPoint/tongyong_hongdian_b';
        } else if (type == RED_TYPE.exclamation) {
            url = 'images/redPoint/tongyong_hongdian_a';
        }
        return url;
    }

    /**初始化 */
    public static init() {
        IAsync.offCaller(this);

    }

    /**检测红点 */
    private static checkPoint(caller: cc.Node, eventType: E_RedEvent, args?: any) {
        let sdPlayer = MyServer.sdPlayer;
        switch (eventType) {
            /**日常任务 */
            case E_RedEvent.RedPoint_Mission_Update:
                {

                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        let isShow = this.getTaskRedPointShow(E_MissionGroup.Daily, E_MissionType.Daily, sdPlayer);
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**主线任务 */
            case E_RedEvent.RedPoint_GroupTask_Update:
                {
                    let groupList = [];
                    const mainConfig: CDMissionMainLine = SDMission.getMainLineMission(sdPlayer, ITimer.getServerTime());
                    const missionList: number[] = [];
                    if (mainConfig) {
                        for (let i = E_CDMissionMainLine.missionId_1; i <= E_CDMissionMainLine.missionId_5; i++) {
                            missionList.push(mainConfig.getAttr(i));
                        }
                    }
                    for (let i = 0, len = missionList.length; i < len; i++) {
                        const config = CDMission.getData(missionList[i]);
                        if (config) {
                            groupList.push(config);
                        }
                    }
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        let isShow = false;
                        for (let i = 0; i < groupList.length; ++i) {
                            const complete = SDMission.isMissionComplete(sdPlayer, groupList[i].id, ITimer.getServerTime());
                            const rewarded = SDMission.isRewardGetted(sdPlayer, groupList[i].id);
                            if (complete && !rewarded) {
                                isShow = true;
                                if (caller.active == false) {
                                    caller.active = true;
                                }
                                return;
                            }
                        }
                        if (!isShow && caller.active == true) {
                            caller.active = isShow;
                        }
                        return isShow;
                    });
                }
                break;
            /**成就入口 */
            case E_RedEvent.RedPoint_Achievement_Update:
                {
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        let isShow = this.achievementIsShow();
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**成就养成 */
            case E_RedEvent.RedPoint_Achievement_YANGCHENG_Update:
                {
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        let isShow = this.getTaskRedPointShow(E_MissionGroup.Cultivate, E_MissionType.Achievement, sdPlayer);
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**成就战斗 */
            case E_RedEvent.RedPoint_Achievement_BATTLE_Update:
                {
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        let isShow = this.getTaskRedPointShow(E_MissionGroup.Battle, E_MissionType.Achievement, sdPlayer);
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**成就资源 */
            case E_RedEvent.RedPoint_Achievement_ZIYUAN_Update:
                {
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        let isShow = this.getTaskRedPointShow(E_MissionGroup.Res, E_MissionType.Achievement, sdPlayer);
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**宠物布阵按钮 */
            case E_RedEvent.RedPoint_Pet_UpFight_Update:
                {
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        let isShow = this.petDmblIsShow();
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**宠物升级 */
            case E_RedEvent.RedPoint_Pet_levelUp_Update:
                {
                    let petID = args;
                    ITimer.clearAll(caller);
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        let isShow = this.getPetPointShow(petID, E_RedEvent.RedPoint_Pet_levelUp_Update);
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**宠物进化 */
            case E_RedEvent.RedPoint_Pet_Evolution_Update:
                {
                    let petID = args;
                    ITimer.clearAll(caller);
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        let isShow = this.getPetPointShow(petID, E_RedEvent.RedPoint_Pet_Evolution_Update);
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**宠物觉醒 */
            case E_RedEvent.RedPoint_Pet_Wake_Update:
                {
                    let petID = args;
                    ITimer.clearAll(caller);
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        let isShow = this.getPetPointShow(petID, E_RedEvent.RedPoint_Pet_Wake_Update);
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**天赋入口 */
            case E_RedEvent.RedPoint_Talent_Update:
                {
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        //是否有天赋点
                        let talentPoint = SDTalent.getUnUseTalentPoint(sdPlayer);
                        let isShow = talentPoint > 0;
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**训练入口 */
            case E_RedEvent.RedPoint_Train_Update:
                {
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        let isShow = this.getTrainCanLevelUp(args);
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**祝福入口 */
            case E_RedEvent.RedPoint_Pray_Update:
                {
                    const vs = CDLordPraySkill.datas.getValues();
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        let isShow = this.getPrayPointShow(vs, args)
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**签到入口 */
            case E_RedEvent.RedPoint_SignIn_Update:
                {
                    const sign = MyServer.sdPlayer.welfare.signIn;
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        const now = TimerUtils.getDayZeroTime(ITimer.getServerTime());
                        let isShow = (now !== sign.lastSignTime);
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**邮件入口 */
            case E_RedEvent.RedPoint_Mail_Update:
                {
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        let mails = MyServer.sdPlayer.mailBox.getMailValues();
                        let isShow = this.getMailIsRead(mails);
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**试炼塔每日宝箱 */
            case E_RedEvent.RedPoint_TrialBox_Update:
                {
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        //是否可以领
                        let isGet = SDTrainTower.isDailyBoxEnable(MyServer.sdPlayer);
                        let isShow = isGet;
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**世界BOSS挑战 */
            case E_RedEvent.RedPoint_WorldBoss_Update:
                {
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        //是否已经挑战
                        let fightTimes = MyServer.sdPlayer.worldBoss.fightTimes;
                        let isShow = fightTimes <= 0;;
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**世界*/
            case E_RedEvent.RedPoint_World_Update:
                {
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        let lock1 = SDFuction.isUnlock(MyServer.sdPlayer, E_FunctionUnLockId.trialTower);
                        let lock2 = SDFuction.isUnlock(MyServer.sdPlayer, E_FunctionUnLockId.worldBoss);
                        let isGet = SDTrainTower.isDailyBoxEnable(MyServer.sdPlayer);
                        let isGet1 = SDTrainTower.isDailyBoxEnable(MyServer.sdPlayer);
                        let fightTimes = MyServer.sdPlayer.worldBoss.fightTimes;
                        let isfightTimes = fightTimes <= 0;;
                        let isShow = (isGet || isGet1 || isfightTimes) && (lock1 || lock2);
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**英雄*/
            case E_RedEvent.RedPoint_Hero_Update:
                {
                    const vs = CDLordPraySkill.datas.getValues();
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        let isGet = SDTalent.getUnUseTalentPoint(sdPlayer) > 0;
                        let isGet1 = this.getTrainCanLevelUp();
                        let isGet2 = this.getPrayPointShow(vs);
                        let isGet3 = this.achievementIsShow();
                        let isShow = isGet || isGet1 || isGet3 || isGet2;
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**宠物*/
            case E_RedEvent.RedPoint_Pet_Update:
                {
                    const vs = MyServer.sdPlayer.petManager.getPetValues()
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        let isGet = this.petDmblIsShow();
                        let isGet1 = false;
                        for (let i = 0; i < vs.length; ++i) {
                            let show1 = this.getPetPointShow(vs[i].petId, E_RedEvent.RedPoint_Pet_levelUp_Update);
                            let show2 = this.getPetPointShow(vs[i].petId, E_RedEvent.RedPoint_Pet_Evolution_Update);
                            let show3 = this.getPetPointShow(vs[i].petId, E_RedEvent.RedPoint_Pet_Wake_Update);
                            if (show1 || show2 || show3) {
                                isGet1 = true;
                                break;
                            }
                        }
                        let isShow = isGet || isGet1;
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**图鉴*/
            case E_RedEvent.RedPoint_Tujian_Update:
                {
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        let isShow = this.getTujianIsShow();
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**新手试炼 */
            case E_RedEvent.RedPoint_NewRecruits_Update:
                {
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        let isShow = this.getNewRecruits();
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**挂机奖励 */
            case E_RedEvent.RedPoint_HandUpReward_Update:
                {
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        let isShow = false//this.isShowHandUpReward(); //策划去掉
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;
            /**在线奖励 */
            case E_RedEvent.RedPoint_WndOnLineReward_Update:
                {
                    ITimer.frameLoop(20, caller, () => {
                        if (!this.isCanCheck(caller)) {
                            return;
                        }
                        let isShow = this.isShowOnlineReward(caller);
                        if (caller.active !== isShow) {
                            caller.active = isShow;
                        }
                    });
                }
                break;

            //default: return false;
        }
    }

    /**在线奖励是否显示 */
    private static isShowOnlineReward(caller: cc.Node): boolean {
        //在线奖励
        let list: CDMission[] = [];
        let player = MyServer.sdPlayer;
        MissionUtils.doingUpdateGroupList2(list, E_MissionType.Daily, E_MissionGroup.OnLine, 0);
        //排序
        MissionUtils.sortMission(list);

        let getRunDt = (): CDMission => {
            for (let i = 0; i < list.length; ++i) {
                const rewarded = SDMission.isRewardGetted(player, list[i].id);
                if (!rewarded) {
                    return list[i];
                }
            }
            return undefined;
        }
        let isShow = false;
        let curData = getRunDt();
        if (!curData) {
            return;
        }
        const complete = SDMission.isMissionComplete(player, curData.id, ITimer.getServerTime());
        if (!complete) {
            isShow = false;
        } else if (complete) {
            isShow = true;
        }
        return isShow;
    }


    /**挂机奖励是否显示 */
    private static isShowHandUpReward(): boolean {
        let dropContent = MyServer.sdPlayer.battleStage.hangUpReward;
        let isShow = dropContent.getItemKeys().length > 0 || (dropContent.getEquipValues().length > 0);
        if (isShow) {
            return true;
        }
        return false;
    }

    /**新兵试炼是否显示 */
    private static getNewRecruits(): boolean {
        let isShow = this.isCanRecReward();
        if (isShow) {
            return true;
        }
        return false;
    }

    /**活动经过第几天
     * 
     * @returns 第几天
     */
    public static getTimeDurDay(): number {
        const status = SDActivity.getOpenStatus(MyServer.sdPlayer, 101);
        if (status.startTime <= 0) {
            return 0;
        }
        let durTime = ITimer.getServerTime() - status.startTime;
        let day = TimerUtils.getTimeArray(durTime)[0];
        let max = CDMissionTrial.datas.getValues().length - 1;
        if (day > max) {
            day = max;
        }
        return day;
    }

    /**是否可以领取奖励 */
    public static isCanRecReward(): boolean {
        const nowTime = ITimer.getServerTime();
        let p = MyServer.sdPlayer;
        //第几天
        let idx = this.getTimeDurDay() + 1;
        for (let i = 0; i < idx; ++i) {
            let missionIDList = this.getMissionIDListByMissionTriaID(i + 1).missionId;
            for (let j = 0; j < missionIDList.length; ++j) {
                let missionID = missionIDList[j];
                let isComp = SDMission.isMissionComplete(p, missionID, nowTime);
                let isRec = SDMission.isRewardGetted(p, missionID);
                if (isComp && !isRec) {
                    return true;
                }
            }
        }
        return false;
    }
    /**
     * 获取任务ID通过试炼表ID
     */
    public static getMissionIDListByMissionTriaID(id: number): CDMissionTrial {
        let targetDt = CDMissionTrial.getData(id);
        return targetDt;
    }

    /**图鉴是否显示 */
    private static getTujianIsShow(): boolean {
        let bookDt = CDHandBook.datas.getValues();
        for (let i = 0; i < bookDt.length; ++i) {
            let bookId = bookDt[i].id;
            let state = MyServer.sdPlayer.handBook.getStatus(bookId);
            if (state === E_HandBookStatus.Doing) {
                return true;
            }
        }
        return false;
    }

    /** 是否需要检查红点
     * 
     * @param caller 
     * @returns 
     */
    private static isCanCheck(caller: cc.Node): boolean {
        if (caller.parent.color.toString() == cc.Color.GRAY.toString()) {
            if (caller.active == true) {
                caller.active = false;
            }
            return false;
        }
        return true;
    }


    /**
     * 宠物布阵
     */
    private static petDmblIsShow(): boolean {
        let maxPosNum = SDPet.getMaxFightPos();
        let countHave = 0;
        let openPosNum = 0;
        for (let i = 0; i < maxPosNum; ++i) {
            const pet = SDPet.getFightPosPet(MyServer.sdPlayer, i + 1);
            let isUnlockPos = SDPet.isFightPosOpen(MyServer.sdPlayer, i + 1);
            if (isUnlockPos) {
                openPosNum += 1;
            }
            if (pet) {
                countHave += 1;
            }
        }
        const list = SDPet.getIdList(MyServer.sdPlayer, E_PetPos.None, 0, [], 1);

        //宠物位置够且有可以上阵的宠物
        if ((countHave < maxPosNum) && (list && list.length > 0) && (openPosNum > countHave)) {
            return true;
        }
        return false;
    }

    /**
     * 成就
     */
    private static achievementIsShow(): boolean {
        //成就类型数
        let cellTypeIdx = 3;
        let isShow = false;
        for (let j = 0; j < cellTypeIdx; ++j) {
            isShow = this.getTaskRedPointShow(E_MissionGroup.Cultivate + j, E_MissionType.Achievement, MyServer.sdPlayer);
            if (isShow) {
                return true;
            }
        }
        return isShow;
    }

    /**邮件红点条件
     * 
     * @param mails 
     * @returns 
     */
    private static getMailIsRead(mails: Mail[]): boolean {
        for (let i = 0; i < mails.length; ++i) {
            let isShow = !mails[i].readed;
            if (isShow) {
                return true;
            }
        }
        return false;
    }

    /**
     * 祝福入口条件判断
     * @param vs 
     * @param selectedPrayId 
     * @returns 
     */
    private static getPrayPointShow(vs: CDLordPraySkill[], selectedPrayId?: number): boolean {
        if (selectedPrayId) {
            let isCanShow = this.prayIsLevelUp(selectedPrayId);
            if (isCanShow) {
                return true
            }
            return false
        }
        for (let i = 0, len = vs.length; i < len; i++) {
            let isCanShow = this.prayIsLevelUp(vs[i].id)
            if (isCanShow) {
                return true
            }
        }
        return false;
    }

    /**祝福是否能够升级
     * 
     * @param selectedPrayId  
     * @returns 
     */
    private static prayIsLevelUp(selectedPrayId: number) {

        const lv = MyServer.sdPlayer.getPrayLevel(selectedPrayId);
        const config = CDLordPraySkill.getData(selectedPrayId);
        const lvConfig = CDLordPraySkillLv.getData(lv + selectedPrayId * 100);
        let isMax = lv >= config.maxLv;
        const costItemId = lvConfig.costItem;
        const enough = MyServer.sdPlayer.getItemNum(costItemId) >= lvConfig.costNum;
        const locked = !SDFuction.isUnlock(MyServer.sdPlayer, lvConfig.reqUnlockid);
        if (!locked && enough && !isMax) {
            return true;
        }
        return false;

    }


    /**宠物红点显示判断
     * 
     * @param petID  宠物ID
     * @param type 红点类型
     * @returns 
     */
    private static getPetPointShow(petID: number, type: E_RedEvent): boolean {
        let costMap = new HashMap<number, number>();
        //材料是否足够
        let enough = true;
        //是否是最大等级
        let isMax = false;
        let pet = MyServer.sdPlayer.petManager.getPet(petID);
        if (!pet) {
            return false;
        }
        if (type === E_RedEvent.RedPoint_Pet_levelUp_Update) {
            let levelConfig: CDPetLv = CDPetLv.getData(pet.petLevel);
            if (!levelConfig) {
                return false;
            }
            costMap.clear();
            for (let i = 0; i < 3; i++) {
                const costItemNum = levelConfig.getAttr(E_CDPetLv.costINum1 + i);
                if (0 === costItemNum) {
                    continue;
                }
                const costItemID = CDPetGlobal.getData(E_PetGlobal.LevelUpCostItem1 + i).value;
                costMap.put(costItemID, costItemNum);
            }

            let petLv = CDPetLv.getData(pet.petLevel);
            let reqPL = petLv ? petLv.reqPlayerLv : 1;
            let pL = MyServer.sdPlayer.playerInfo.level;
            let isReqPlayerLv = reqPL <= pL;
            isMax = SDPet.isPetLevelMax(pet) || !isReqPlayerLv;

        } else if (type === E_RedEvent.RedPoint_Pet_Evolution_Update) {
            let levelConfig: CDPetRank = CDPetRank.getData(pet.evolutionLevel);
            if (!levelConfig) {
                return false;
            }
            let config: CDPet = CDPet.getData(pet.configId);
            costMap.clear();
            for (let i = 0; i < 3; i++) {
                const costItemNum = levelConfig.getAttr(E_CDPetRank.costINum1 + i);
                if (0 === costItemNum) {
                    continue;
                }
                const costItemID = i === 0 ? config.rankItem : CDPetGlobal.getData(E_PetGlobal.EvolutionCostItem1 + i).value;
                const itemConfig = CDItem.getData(costItemID);
                if (!itemConfig) {
                    continue;
                }
                costMap.put(costItemID, costItemNum);
            }
            isMax = SDPet.isPetEvolutionMax(pet);

        } else if (type === E_RedEvent.RedPoint_Pet_Wake_Update) {
            const config = CDPet.getData(pet.configId);
            const wakeConfig = CDPetWake.getData(config.wakeBaseid + pet.wakeLevel);
            const costItemNum = wakeConfig ? wakeConfig.costNum : null;
            const costItemID = wakeConfig ? wakeConfig.costItem : null;
            const itemConfig = CDItem.getData(costItemID);
            if (itemConfig) {
                costMap.clear();
                costMap.put(costItemID, costItemNum);
            }
            isMax = !wakeConfig;
        }
        const ks = costMap.getKeys();
        const vs = costMap.getValues();
        for (let i = 0, len = ks.length; i < len; i++) {
            if (CDItem.getData(ks[i]) && MyServer.sdPlayer.getItemNum(ks[i]) < vs[i]) {
                enough = false;
                break;
            }
        }
        /**消耗材料够 且不是最高级别 */
        let isShow = enough && !isMax;
        return isShow;
    }

    /**
     * 判断任务红点是否显示
     * @param missionGroupType  E_MissionGroup (养成 战斗 资源)
     * @param player 
     * @returns 
     */
    private static getTaskRedPointShow(missionGroupType: E_MissionGroup, MissionType: E_MissionType, player: Player): boolean {
        const nowTime = ITimer.getServerTime();
        let achievementlist: CDMission[] = [];
        MissionUtils.doingUpdateGroupList2(achievementlist, MissionType, missionGroupType, 1);
        //完成且未领取
        for (let i = 0; i < achievementlist.length; ++i) {
            const complete = SDMission.isMissionComplete(player, achievementlist[i].id, nowTime);
            const rewarded = SDMission.isRewardGetted(player, achievementlist[i].id);
            if (complete && !rewarded) {
                return true;
            }
        }
        //顶部进度条
        let activityList = SDMission.getDailyActivityMissionList(MyServer.sdPlayer, ITimer.getServerTime());
        for (let i = 0; i < activityList.length; ++i) {
            const complete = SDMission.isMissionComplete(player, activityList[i].id, nowTime);
            const rewarded = SDMission.isRewardGetted(player, activityList[i].id);
            if (complete && !rewarded) {
                return true;
            }
        }
        return false;
    }

    /**训练是否可以升级
     * 
     */
    public static getTrainCanLevelUp(pos?: number): boolean {
        if (pos >= 0) {
            let isCanLevelOk = this.trainIsLevelOk(pos, 1, 10);
            let itemEnough = this.trainIsItemEnough(pos, 1, 10);
            if (isCanLevelOk && itemEnough) {
                return true;
            }
            return false;
        }
        for (let i = 0; i < E_TrainPos.EnumCount; i++) {
            let isCanLevelOk = this.trainIsLevelOk(i, 1, 10);
            let itemEnough = this.trainIsItemEnough(i, 1, 10);
            if (isCanLevelOk && itemEnough) {
                return true;
            }
        }
        return false;
    }

    //训练是否满足训练条件1
    private static trainIsLevelOk(pos: number, times1: number, times2: number): boolean {

        let onetimeOk = this.isLevelOK(pos, times1);
        let tenTimeOk = this.isLevelOK(pos, times2);
        if (onetimeOk || tenTimeOk) {
            return true;
        }
        return false;
    }
    //训练是否满足训练条件2
    private static trainIsItemEnough(pos: number, times1: number, times2: number): boolean {

        let o = this.getNeedItemNum(pos, times1);
        let t = this.getNeedItemNum(pos, times2);
        let e1 = this.isItemEnough(o);
        let e2 = this.isItemEnough(t);
        if (e1 || e2) {
            return true;
        }
        return false;
    }

    /**
     * 训练等级是否满足要求
     * @param pos 
     * @param times 
     */
    protected static isLevelOK(pos: number, times: number): boolean {
        const cks = CDLordTraining.datas.getKeys();
        const maxLevel = cks[cks.length - 1];
        const train = MyServer.sdPlayer.train;
        const lv = train.getLevel(pos);
        const tlv = SDTrain.getMaxLevel(lv, times);
        if (lv >= maxLevel) {
            return false;
        }

        if (lv === tlv) {
            return true;
        }
        if (lv === tlv) {
            return true;
        }
        const config = CDLordTraining.getData(tlv - 1);
        if (config) {
            return config.reqLv <= MyServer.sdPlayer.playerInfo.level;
        }
        return true;
    }


    /**
     * 训练道具是否充足
     * @param need 
     * @returns 
     */
    protected static isItemEnough(need: HashMap<number, number>): boolean {
        const player = MyServer.sdPlayer;
        const ks = need.getKeys();
        const vs = need.getValues();
        for (let i = 0, len = ks.length; i < len; i++) {
            const have = player.getItemNum(ks[i]);
            if (vs[i] > have) {
                return false;
            }
        }
        return true;
    }
    /**
     * 训练获取需要道具的数量
     * @param config 
     * @param times 
     */
    protected static getNeedItemNum(pos: number, times: number): HashMap<number, number> {
        const train = MyServer.sdPlayer.train;
        const lv = train.getLevel(pos);
        const tlv = SDTrain.getMaxLevel(lv, times);
        const ns = SDTrain.getLevelupNeedItem(lv, tlv);
        return ns;
    }

}