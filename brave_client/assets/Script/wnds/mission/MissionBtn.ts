import { IAsync } from "../../api/event/IAsync";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { ITimer } from "../../api/timer/ITimer";
import { E_MissionGroup } from "../../data/defs/mission/E_MissionGroup";
import { CDMission } from "../../data/excel/CDMission";
import { MyServer } from "../../data/MyServer";
import { SDMission } from "../../data/server/SDMission";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { Proto } from "../../proto/Proto";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndGetReward } from "../com/WndGetReward";
import { onlineRewardUtils } from "../onLineReward/onlineRewardUtils";
import { WndJumpTo } from "../utils/WndJumpTo";
import { WndMissionGrowup } from "./WndMissionGrowup";

/**
 * 任务按钮
 */
export abstract class MissionBtn {


    /**
     * 初始化
     * @param node 
     * @param config 
     */
    public static initCom(node: cc.Node, config: CDMission, parentWnd: PrefabUIWnd): void {
        const btnBg = NodeUtils.getChildByName(node, 'mission_btn');
        if (!config || !btnBg) {
            return;
        }

        const btnWord = btnBg.children[3].getComponent(cc.Label);

        let firstTime = true;
        let lastComplete = false;
        let lastRewarded = false;

        const update = () => {
            if (!node.activeInHierarchy) {
                return;
            }
            const player = MyServer.sdPlayer;
            const rewarded = SDMission.isRewardGetted(player, config.id);
            const complete = SDMission.isMissionComplete(player, config.id, ITimer.getServerTime());

            if (!firstTime
                && lastComplete === complete
                && lastRewarded === rewarded) {
                return;
            }

            firstTime = false;
            lastComplete = complete;
            lastRewarded = rewarded;
            Button.removeDefaultListener(btnBg);

            let btnBgIdx = -1;
            if (rewarded) {
                btnBgIdx = 2;
                btnWord.string = LanguageUtils.getV(604);
            }
            else if (complete) {
                btnBgIdx = 1;
                btnWord.string = LanguageUtils.getV(603);
                Button.addDefaultListener(btnBg, () => {
                    this.getReward(node, config.id);
                });
            }
            else {
                btnBgIdx = 0;
                //在线奖励特殊处理
                if (config.group == E_MissionGroup.OnLine) {
                    let update = () => {
                        btnBg.children[4].children[0].getComponent(cc.Label).string = onlineRewardUtils.getTimeStr(config);;
                    }
                    ITimer.clearAll(btnBg.children[4].children[0])
                    ITimer.frameLoop(10, btnBg.children[4].children[0], update);


                } else {
                    btnWord.string = LanguageUtils.getV(602);
                    if (config.jumpID > 0) {
                        if (WndJumpTo.modelisUnlock(config.jumpID)) {
                            Button.addDefaultListener(btnBg, () => {
                                this.jumpTo(config.jumpID, parentWnd);
                            });
                            btnBg.gray = false;
                        } else {
                            btnBg.gray = true;
                        }
                    }
                    else {
                        btnBg.gray = true;
                    }
                }

            }
            /**是否开启任务 */
            const isMissionOpen = SDMission.isMissionOpen(player, config.id, ITimer.getServerTime());
            if (config.group == E_MissionGroup.OnLine) {
                if (!isMissionOpen) {
                    btnBg.children[5].children[0].getComponent(cc.Label).string = LanguageUtils.getV(1108);
                }
                btnBg.children[5].active = !isMissionOpen;
                btnBg.children[3].active = btnBgIdx == 1 || !isMissionOpen;
                btnBg.children[4].active = btnBgIdx == 0 && isMissionOpen;
            }

            //切换按钮背景
            const btnChs = btnBg.children;
            for (let i = 0; i < 3; i++) {
                if (config.group == E_MissionGroup.OnLine) {
                    if (!isMissionOpen) {
                        btnChs[i].active = false;
                    } else {
                        if (i == 0) {
                            btnChs[i].active = false;
                        } else {
                            btnChs[i].active = i === btnBgIdx;
                        }
                    }

                } else {
                    btnChs[i].active = i === btnBgIdx;
                }
            }
        };
        update();
        ITimer.clearAll(btnBg);
        ITimer.frameLoop(10, btnBg, update);
    }

    /**
    * 跳转
    * @param jumpID 
    */
    protected static jumpTo(jumpID: number, closeWnd: PrefabUIWnd): void {
        let cb = () => {
            if (closeWnd && cc.isValid(closeWnd)) {
                closeWnd.close();
            }

        }
        WndJumpTo.process(jumpID, cb);
    }


    /**
     * 获取奖励
     * @param missionID 
     */
    public static getReward(node: cc.Node, missionID: number, cb?: Function): void {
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
                if (WndMgr.getWindowsByClass(WndMissionGrowup)) {
                    IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.updateMissionGrowup));
                }
                WndGetReward.open(drop);
                if (cb) {
                    cb();
                }
                // SuspendTip.add('领取奖励成功');
            }
        });
    }
}