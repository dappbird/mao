import AndroidNativeAds from "../../adapter/AndroidNativeAds";
import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { MathUtils } from "../../api/math/MathUtils";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { ITimer } from "../../api/timer/ITimer";
import { StringUtils } from "../../api/utils/StringUtils";
import { E_MissionGroup } from "../../data/defs/mission/E_MissionGroup";
import { CDDrop } from "../../data/excel/CDDrop";
import { CDLotteryBase } from "../../data/excel/CDLotteryBase";
import { CDLotteryTurntable } from "../../data/excel/CDLotteryTurntable";
import { CDMission } from "../../data/excel/CDMission";
import { MyServer } from "../../data/MyServer";
import { SDDrop } from "../../data/server/SDDrop";
import { SDLottery } from "../../data/server/SDLottery";
import { SDMission } from "../../data/server/SDMission";
import { Mission } from "../../data/struct/Mission";
import { Proto } from "../../proto/Proto";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { CommonTop2Layer } from "../com/layers/CommonTop2Layer";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndGetReward } from "../com/WndGetReward";
import { WndIconUtils } from "../utils/WndIconUtils";

/**
 * 转盘
 */
export class WndTurntable extends PrefabUIWnd {
    /**选中可领取奖励事件 */
    private static readonly SEL_REWARD_EVENT_NAME = 'WndMission_SEL_REWARD_EVENT_NAME';
    /**抽奖中 */
    private islottery: boolean = false;
    /**是否是广告抽奖 */
    private isAdLottery: boolean = false;
    //奖品列表数
    private rewardNum: number = 8;
    /**转盘旋转次数 */
    private rotateTime: number = 10;
    /**动画持续时间 */
    private during: number = 5;
    rewardIdx: number;
    turn_bg: cc.Node;
    missionData: CDMission[] = [];
    reTimes: cc.Node;
    adNode: cc.Node;
    freestr: cc.Node;
    adStr: cc.Node;
    zhuanpan_quan_02: cc.Node;
    dailyReTimes: cc.Node;
    button_Lottery: cc.Node;

    public constructor() {
        super();
        this.fullScreen = true;
    }

    /**
     * 初始化窗体
     */
    public init(): void {
        this.loadUIPrefab('turntable/turntable');
    }


    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {
        //通用上层
        CommonTop2Layer.init(node);
        this.initData();
        //返回按钮
        let backBtn = NodeUtils.getChildByName(node, 'btn_back');
        Button.addDefaultListener(backBtn, () => {
            if (this.islottery) {
                SuspendTip.add('抽奖中,请稍后');
                return;
            }
            this.close();
        })
        //规则
        let btn_tip = NodeUtils.getChildByName(node, 'btn_tip');
        Button.addDefaultListener(btn_tip, () => {
            //规则
        })


        this.button_Lottery = NodeUtils.getChildByName(node, 'button_c');
        NodeUtils.getChildByName(this.button_Lottery, 'freestr').getComponent(cc.Label).string = LanguageUtils.getV(1103);
        NodeUtils.getChildByName(this.button_Lottery, 'adStr').getComponent(cc.Label).string = LanguageUtils.getV(1104);
        Button.addDefaultListener(this.button_Lottery, () => {
            if (this.islottery) {
                SuspendTip.add('抽奖中,请稍后');
                return;
            }

            this.lottery();
        })
        this.turn_bg = NodeUtils.getChildByName(this.prefabUINode, 'turn_bg');
        this.initReward();
        this.setBtnState();
        this.initPreRewardList();
        this.initProgressBar();
    }

    /**奖励预览 */
    private initPreRewardList() {
        //任务说明
        {
            const bg = NodeUtils.getChildByName(this.prefabUINode, 'renwu_huodudi');
            const view = NodeUtils.getChildByName(bg, 'scroll_view_root');
            const viewItem = NodeUtils.getChildByName(bg, 'wupinkuang_01');
            let drop: SDDrop = null;

            const getCellTypeID = (idx: number, typeID: number[]) => {
                if (idx >= 0 && idx < drop.getDropCount()) {
                    typeID[0] = 1;
                    typeID[1] = idx;
                }
                else {
                    typeID[0] = -1;
                    typeID[1] = -1;
                }
            };

            const updateCell = (type: number, idx: number, cell: cc.Node) => {
                cell.x = 0;
                cell.y = 0;
                ComItemNodeUtils.updateClientDrop(cell, drop, idx);
            };

            const ctrl = ScrollViewUtils.createCells(view, viewItem, getCellTypeID, updateCell, false,
                { rowColSize: 1, cellDx: 20, cellDy: 20, autoInMiddle: true });

            let lastConfig: CDMission = null;
            const updateReward = (data: CDMission, posNode: cc.Node) => {
                let wp = posNode.parent.convertToWorldSpaceAR(cc.v2(posNode.x, posNode.y));
                let lp = bg.parent.convertToNodeSpaceAR(wp);
                bg.x = lp.x;
                bg.active = true;
                ITimer.clearAll(bg);
                ITimer.frameOnce(60, bg, () => {
                    bg.active = false;
                })
                const config = data;
                if (config === lastConfig) {
                    return;
                }
                lastConfig = config;

                if (drop) {
                    drop.destroy();
                }
                if (config) {
                    drop = SDDrop.create().addPossibleDrop(MyServer.sdPlayer, config.reward);
                    ctrl.resetCapacity(Math.min(3, drop.getDropCount()));
                    ctrl.updateAll();
                }
                else {
                    ctrl.resetCapacity(0);
                    ctrl.updateAll();
                }
            };
            IAsync.on(WndTurntable.SEL_REWARD_EVENT_NAME, bg, updateReward);
        }
    }

    private initData() {
        let group = E_MissionGroup.TurnTable;
        let datas = CDMission.datas.getValues();
        for (let i = 0; i < datas.length; ++i) {
            if (datas[i].group == group) {
                this.missionData.push(datas[i]);
            }
        }
        this.adNode = NodeUtils.getChildByName(this.prefabUINode, 'ad');
        this.freestr = NodeUtils.getChildByName(this.prefabUINode, 'freestr');
        this.freestr.getComponent(cc.Label).string = LanguageUtils.getV(1103);
        this.adStr = NodeUtils.getChildByName(this.prefabUINode, 'adStr');
        this.adStr.getComponent(cc.Label).string = LanguageUtils.getV(1104);
        this.zhuanpan_quan_02 = NodeUtils.getChildByName(this.prefabUINode, 'zhuanpan_quan_02');
        this.reTimes = NodeUtils.getChildByName(this.prefabUINode, 'reTimes');
        this.dailyReTimes = NodeUtils.getChildByName(this.prefabUINode, 'dailyTimes');
    }

    /**
     * 抽奖状态更改
     */
    private setBtnState() {
        let lotteryDt = CDLotteryBase.getData(401);
        /**今日免费 */
        let dailyFreeTimes = lotteryDt.freeTimes;
        /**今日总次数 */
        let totalTimes = lotteryDt.limitid;
        const update = () => {
            const useTimes = MyServer.sdPlayer.lottery.getLotteryTimesDaily(lotteryDt.id);
            //抽奖状态
            if (useTimes < dailyFreeTimes) {
                this.reTimes.getComponent(cc.Label).string = LanguageUtils.getV(1105) + (dailyFreeTimes - useTimes);
                this.reTimes.active = true;
                this.adNode.active = false;
                this.active = true;
                this.adStr.active = false;
                this.freestr.active = true;
            } else {
                this.reTimes.active = false;
                this.adNode.active = true;
                this.freestr.active = false;
                this.adStr.active = true;
                this.isAdLottery = true;
            }
            this.dailyReTimes.getComponent(cc.Label).string = LanguageUtils.getV(1107) + (totalTimes - useTimes) + '/' + totalTimes;
            this.button_Lottery.active = useTimes < totalTimes;
        }
        update();

        // IAsync.on(Lottery.EVENT_ID, this, update);

    }

    /**
     * 获取奖励
     * @param missionID 
     */
    private getReward(node: cc.Node, missionID: number): void {
        IAsync.on(Proto.reqMissionGetReward(missionID), node, (code: number, drop: string) => {
            if (code > 0) {
                switch (code) {
                    case 1:
                        SuspendTip.add('不可重复领取奖励');
                        break;

                    case 2:
                        SuspendTip.add('任务未开启，领取奖励失败');
                        break;

                    case 3:
                        SuspendTip.add('任务未完成，领取奖励失败');
                        break;

                    default:
                        break;
                }
            }
            else if (code === 0) {
                //重新更新成长任务列表
                WndGetReward.open(drop);
            }
            return true;
        });
    }

    /**
     * 顶部进度条奖励
     */
    private initProgressBar() {
        let missionValueList = this.missionData;
        let barBg = NodeUtils.getChildByName(this.prefabUINode, 'progress_bg')
        const bar = NodeUtils.getChildByName(barBg, 'progress_bar');
        let item = NodeUtils.getChildByName(barBg, 'item_prefab');
        let itemRoot = NodeUtils.getChildByName(barBg, 'itemRoot');
        let topCurUseNum = NodeUtils.getChildByName(this.zhuanpan_quan_02, 'activity_count');
        let lotteryDt = CDLotteryBase.getData(401);
        const player = MyServer.sdPlayer;
        for (let i = 0; i < missionValueList.length; ++i) {
            let newRewardItem = NodeUtils.instantiate(item);
            let activity_count = NodeUtils.getChildByName(newRewardItem, 'activity_count')
            let curMission: CDMission = missionValueList[i];
            let taskValue_1_1 = curMission.taskValue_1_1;
            activity_count.getComponent(cc.Label).string = taskValue_1_1.toString();
            let red = NodeUtils.getChildByName(newRewardItem, 'red');
            let updateRed = (data: CDMission) => {
                const nowTime = ITimer.getServerTime();
                const iscomp = SDMission.isMissionComplete(player, curMission.id, nowTime);
                const isRewared = SDMission.isRewardGetted(player, curMission.id);

                red.active = iscomp && !isRewared;
            }
            updateRed(curMission);
            IAsync.on(Mission.EVENT_ID, red, (k) => {
                updateRed(curMission);
            })
            //按钮状态->更新图标
            {
                const icon_bg = NodeUtils.getChildByName(newRewardItem, 'icon_bg');
                const none = NodeUtils.getChildByName(icon_bg, 'none');
                const can = NodeUtils.getChildByName(icon_bg, 'can');
                const al = NodeUtils.getChildByName(icon_bg, 'al');
                Button.addDefaultListener(newRewardItem, () => {
                    const nowTime = ITimer.getServerTime();
                    const iscomp = SDMission.isMissionComplete(player, curMission.id, nowTime);
                    const isRewared = SDMission.isRewardGetted(player, curMission.id);

                    if (!iscomp) {
                        IAsync.dispatch(WndTurntable.SEL_REWARD_EVENT_NAME, curMission, newRewardItem);
                    } else if (!isRewared && iscomp) {
                        this.getReward(this, curMission.id);
                    }
                });
                if (i === missionValueList.length - 1) {
                    Loader.loadDynamicSprite(can, 'images/turntable/zhuanpan_bx_03');
                    Loader.loadDynamicSprite(none, 'images/turntable/zhuanpan_bx_03');
                }
                const update = () => {
                    const useTimes = player.lottery.getLotteryTimesDaily(lotteryDt.id);
                    const nowTime = ITimer.getServerTime();
                    const iscomp = SDMission.isMissionComplete(player, curMission.id, nowTime);
                    const isRewared = SDMission.isRewardGetted(player, curMission.id);
                    none.active = !iscomp;
                    can.active = iscomp && !isRewared;
                    al.active = isRewared;
                    topCurUseNum.getComponent(cc.Label).string = useTimes.toString();
                }
                update();
                IAsync.on(Mission.EVENT_ID, icon_bg, update);
            }
            newRewardItem.active = true;
            newRewardItem.parent = itemRoot;
            //转盘单个
            let width = barBg.width;
            let simplePos = width / missionValueList.length;
            newRewardItem.x = (i + 1) * simplePos;
            if (i == 0) {
                IAsync.dispatch(WndTurntable.SEL_REWARD_EVENT_NAME, curMission, newRewardItem);
            }
        }
        //进度值
        {
            let updateBar = () => {
                const useNum = MyServer.sdPlayer.lottery.getLotteryTimesDaily(lotteryDt.id);
                if (missionValueList[missionValueList.length - 1].taskValue_1_1 < useNum) {
                    bar.width = bar.parent.width;
                    return;
                }
                for (let i = missionValueList.length - 1; i >= 0; i--) {
                    if (useNum >= missionValueList[i].taskValue_1_1) {
                        let r = 1;
                        if (i < missionValueList.length - 1) {
                            const rt = i + (useNum - missionValueList[i].taskValue_1_1) / (missionValueList[i + 1].taskValue_1_1 - missionValueList[i].taskValue_1_1);
                            r = MathUtils.clamp((r + rt) / missionValueList.length, 0, 1);
                        }
                        bar.width = bar.parent.width * r;
                        break;
                    }
                    if (i == 0 && useNum < missionValueList[i].taskValue_1_1) {
                        let r = 1;
                        const rt = i + (useNum - missionValueList[i].taskValue_1_1) / missionValueList[i].taskValue_1_1;
                        r = MathUtils.clamp((r + rt) / missionValueList.length, 0, 1);
                        bar.width = bar.parent.width * r;
                    }

                }
            };
            updateBar();
            IAsync.on(Mission.EVENT_ID, bar, updateBar);
        }
    }

    /**
     * 奖励列表显示
     */
    private initReward() {
        let itemList = CDLotteryTurntable.datas.getValues();
        let rewardItemNode = NodeUtils.getChildByName(this.prefabUINode, 'rewardItemNode');
        for (let i = 0; i < itemList.length; ++i) {
            let itemPrefab = NodeUtils.instantiate(rewardItemNode);
            let drapDt = this.getDropDt(itemList[i].id);
            itemPrefab.parent = this.turn_bg;
            itemPrefab.angle = i * 360 / this.rewardNum;
            let path = WndIconUtils.getItemIconUrl(drapDt.itemid);
            let icon = NodeUtils.getChildByName(itemPrefab, 'icon');
            Button.addDefaultListener(icon, () => {
                ComItemNodeUtils.defaultClick(drapDt.itemType, drapDt.itemid, true);
            })
            Loader.loadDynamicSprite(icon, path);
            let num = NodeUtils.getChildByName(itemPrefab, 'num');
            num.getComponent(cc.Label).string = 'x' + StringUtils.getBigNumberShow(drapDt.num);
            itemPrefab.active = true;
        }
    }

    /**
     * 
     * @param id 掉落ID
     * @returns 
     */
    private getDropDt(id: number): CDDrop {
        let data = CDDrop.datas.getValues();
        for (let i = 0; i < data.length; ++i) {
            if (id == data[i].id) {
                return data[i];
            }
        }
        SuspendTip.add('无掉落数据');
        return null;
    }

    /**开始抽奖 */
    private startLottery(drop: string) {
        let lotterying = () => {
            let targetAngle = this.rotateTime * -360 + (this.rewardIdx - 1) * (-360 / this.rewardNum);
            this.turn_bg.angle %= -360;
            cc.tween(this.turn_bg)
                .to(this.during, { angle: targetAngle }, { easing: 'cubicInOut' })
                .call(() => {
                    WndGetReward.open(drop);
                    this.islottery = false;
                    this.setBtnState();
                })
                .start();
        }

        if (this.isAdLottery) {
            let startTime = ITimer.getServerTime();
            this.reqMovie(startTime, 0, () => {
                let fail = () => {
                    SuspendTip.add('观看广告失败,请重试.')
                }
                let success = () => {
                    AndroidNativeAds.showLog('开始抽奖');
                    ITimer.frameOnce(60, this, () => {
                        let checkOnline = () => {
                            let isOnline = MyServer.isOnLine;
                            if (isOnline) {
                                ITimer.clear(this, checkOnline);
                                let endTime = ITimer.getServerTime();
                                this.reqMovie(startTime, endTime, (code: number) => {
                                    if (0 === code) {
                                        lotterying();
                                    }
                                    this.islottery = false;
                                })
                            }
                        }
                        ITimer.frameLoop(1, this, checkOnline);
                    })
                }
                AndroidNativeAds.showRewardVideoAd({ success, fail })
            });

        } else {
            lotterying();
        }


    }

    /**
     * 抽奖协议
     * @param config 
     * @param times 
     */
    protected lottery(): void {
        if (this.islottery) {
            return;
        }
        this.islottery = true;
        const costInfo = [];
        let lotteryDt = CDLotteryBase.getData(401);
        let num = SDLottery.getCostItemNum(MyServer.sdPlayer, lotteryDt, 1)
        costInfo[0] = lotteryDt.costType;
        costInfo[1] = lotteryDt.costItem;
        costInfo[2] = num;
        IAsync.on(Proto.reqLottery(1, lotteryDt.id, costInfo), this, (code: number, drop: string, times, newPetIdList: number[], dropIDs: number[]) => {
            if (0 === code) {
                this.rewardIdx = dropIDs[0];
                this.startLottery(drop);
            } else {
                this.islottery = false;
            }
            return true;
        });
    }

    /**请求看广告 */
    private reqMovie(startTime: number, endTime: number, cb?) {
        IAsync.on(Proto.reqWatchAD(startTime, endTime), this, (code: number) => {
            if (cb) {
                cb(code);
            }
            return true;
        });
    }

}