
import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { Tween } from "../../api/tween/Tween";
import { ApiUtils } from "../../api/utils/ApiUtils";
import { StringUtils } from "../../api/utils/StringUtils";
import { E_MissionGroup } from "../../data/defs/mission/E_MissionGroup";
import { E_MissionType } from "../../data/defs/mission/E_MissionType";
import { E_RandomEventType } from "../../data/defs/random_event/E_RandomEventType";
import { E_ShopId } from "../../data/defs/shop/E_ShopId";
import { E_FunctionUnLockId } from "../../data/defs/unlock/E_FunctionUnLockId";
import { CDItem } from "../../data/excel/CDItem";
import { CDMission } from "../../data/excel/CDMission";
import { CDMissionMainLine } from "../../data/excel/CDMissionMainLine";
import { CDStage } from "../../data/excel/CDStage";
import { CDStageGlobal } from "../../data/excel/CDStageGlobal";
import { MyServer } from "../../data/MyServer";
import { E_RedEvent, RedSpot, RED_TYPE } from "../../data/RedSpot";
import { SDDrop } from "../../data/server/SDDrop";
import { SDMission } from "../../data/server/SDMission";
import { SDRandomEvent } from "../../data/server/SDRandomEvent";
import { E_GameStage, GameStage } from "../../data/struct/GameStage";
import { RandomEventItem } from "../../data/struct/RandomEventItem";
import { RandomEventMission } from "../../data/struct/RandomEventMission";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { WndActivity } from "../activity/WndActivity";
import { DelegatesTool } from "../delegates/DelegatesTool";
import { WndDelegatesDetail } from "../delegates/WndDelegatesDetail";
import { guideTool } from "../guide/guideTool";
import { WndMail } from "../mail/WndMail";
import { MissionBtn } from "../mission/MissionBtn";
import { MissionUtils } from "../mission/MissionUtils";
import { WndMissionDaily } from "../mission/WndMissionDaily";
import { WndMissionGrowup } from "../mission/WndMissionGrowup";
import { newRecruitsTool } from "../newRecruits/newRecruitsTool";
import { WndnewRecruits } from "../newRecruits/WndnewRecruits";
import { onlineRewardUtils } from "../onLineReward/onlineRewardUtils";
import { WndOnLineReward } from "../onLineReward/WndOnLineReward";
import { shopTool } from "../shop/shopTool";
import { WndMysteryShop } from "../shop/WndMysteryShop";
import { E_SHOP_TYPE } from "../shop/WndShop";
import { WndTurntable } from "../turntable/WndTurntable";
import { LockFunctionUtils, lockType } from "../utils/LockFunctionUtils";
import { WndSignIn } from "../walfare/WndSignIn";
import { WndHangup } from "../world/WndHangup";



/**
 * 关卡主页信息
 */
export class MainStageInfoLayer extends cc.Node {

    /**预制资源 */
    protected prefabNode: cc.Node;

    public constructor() {
        super();

        this.width = WndMgr.getScreenWidth();
        this.height = WndMgr.getScreenHeight();
        console.log(this.width, this.height);
        NodeUtils.addDefaultWidget(this);
        Loader.loadRes('prefabs/main/main_stage_info', cc.Prefab, (err: any, res: cc.Prefab) => {
            if (ApiUtils.isDestroyed(this)) {
                return;
            }
            const node = NodeUtils.instantiate(res);
            node.zIndex = 1;
            this.addChild(node);

            //初始化ui
            this.prefabNode = node;
            this.initUI(node);

            //延迟出来
            node.opacity = 0;
            ITimer.once(60, node, () => {
                Tween.to(node, { opacity: 255 }, 1000);
            });
        });
    }


    /**
     * 初始化界面
     * @param node 
     */
    protected initUI(node: cc.Node): void {
        this.initBtns(node);
        this.initHangup();
        this.initMainLineMission();
    }


    /**
     * 挂机产出
     */
    private initHangup(): void {
        const layer = NodeUtils.getChildByName(this.prefabNode, 'layer');
        const biaoti = NodeUtils.getChildByName(this.prefabNode, 'guide_biaoti');
        const exp = NodeUtils.getChildByName(biaoti, 'exp');
        const coin = NodeUtils.getChildByName(biaoti, 'coin');
        const magic = NodeUtils.getChildByName(biaoti, 'magic');
        const hour_exp = exp.children[1].getComponent(cc.Label);
        const hour_coin = coin.children[1].getComponent(cc.Label);
        const hour_magic = magic.children[1].getComponent(cc.Label);
        const hour_exp_title = exp.children[0].getComponent(cc.Label);
        const hour_coin_title = coin.children[0].getComponent(cc.Label);
        const hour_magic_title = magic.children[0].getComponent(cc.Label);

        const expMin = NodeUtils.getChildByName(exp, 'hour');
        const coinMin = NodeUtils.getChildByName(coin, 'hour');
        const magicMin = NodeUtils.getChildByName(magic, 'hour');
        let nodeArr = [expMin, coinMin, magicMin];
        for (let i = 0; i < nodeArr.length; ++i) {
            nodeArr[i].getComponent(cc.Label).string = '/' + LanguageUtils.getV(319);
        }
        biaoti.name = guideTool.getGuideBtnNameByIdx(2);
        const update = () => {
            const stageConfig = CDStage.getData(MyServer.sdPlayer.battleStage.battleStageId);
            if (stageConfig) {
                hour_exp.string = StringUtils.getBigNumberShow(stageConfig.outputExp);
                hour_coin.string = StringUtils.getBigNumberShow(stageConfig.outputGold);
                hour_magic.string = StringUtils.getBigNumberShow(stageConfig.outputStone);
                hour_exp_title.string = LanguageUtils.getV(CDItem.getData(CDStageGlobal.getData(7).value).name);
                hour_coin_title.string = LanguageUtils.getV(CDItem.getData(CDStageGlobal.getData(8).value).name);
                hour_magic_title.string = LanguageUtils.getV(CDItem.getData(CDStageGlobal.getData(9).value).name);
            }
            else {
                hour_exp.string = '0';
                hour_coin.string = '0';
                hour_magic.string = '0';
            }
        }
        update();
        IAsync.on(GameStage.EVENT_ID, layer, (k: E_GameStage) => {
            if (k === E_GameStage.HANG_UP_STAGE_ID) {
                update();
            }
        });
    }


    /**
     * 主线任务
     */
    private initMainLineMission(): void {

        const main = NodeUtils.getChildByName(this.prefabNode, 'main_dibu');
        main.name = guideTool.getGuideBtnNameByIdx(11);
        let event = [E_RedEvent.RedPoint_GroupTask_Update];
        RedSpot.addRedPoint(main.getChildByName('icon_bg'), event, RED_TYPE.common);
        //响应
        {
            const lockId = E_FunctionUnLockId.mainTask;
            LockFunctionUtils.listenUnLockState(MyServer.sdPlayer, main, lockId, lockType.hide);

            const cb = () => {
                //获取未领取的主线任务
                const nowTime = ITimer.getServerTime();
                let mainConfig: CDMissionMainLine = SDMission.getMainLineMission(MyServer.sdPlayer, nowTime);
                if (mainConfig) {
                    let isCompl = SDMission.isMissionComplete(MyServer.sdPlayer, mainConfig.missionId, nowTime);
                    if (isCompl) {
                        MissionBtn.getReward(main, mainConfig.missionId);
                    } else {
                        WndMissionGrowup.open();
                    }
                } else {
                    WndMissionGrowup.open();
                }
            }

            Button.addDefaultListener(main, () => {
                LockFunctionUtils.isShowLockTips(lockId, cb);
            });
            main.getComponent(cc.Button).zoomScale = 1.03;
        }


        const title = NodeUtils.getChildByName(main, 'title');
        const namev = NodeUtils.getChildByName(title, 'namev').getComponent(cc.Label);
        const curv = NodeUtils.getChildByName(title, 'curv').getComponent(cc.Label);
        const maxv = NodeUtils.getChildByName(title, 'maxv').getComponent(cc.Label);
        const icon = NodeUtils.getChildByName(main, 'icon_bg').children[0];

        //名称
        {
            const typev = title.children[0].getComponent(cc.Label);
            typev.string = '[' + LanguageUtils.getV(611) + ']';
        }

        const progress: number[] = [];
        let lastConfig: CDMissionMainLine = null;
        let drop: SDDrop = null;

        const updateMainLine = () => {
            const mainConfig = SDMission.getMainLineMission(MyServer.sdPlayer, ITimer.getFrameTime());
            if (mainConfig === lastConfig) {
                return;
            }

            main.active = false;

            lastConfig = mainConfig;
            if (!mainConfig) {
                return;
            }

            const config = CDMission.getData(mainConfig.missionId);
            if (!config) {
                return;
            }

            main.active = true;
            namev.string = LanguageUtils.getV(config.name);

            //图标
            {
                if (drop) {
                    drop.destroy();
                }
                drop = SDDrop.create().addPossibleDrop(MyServer.sdPlayer, config.reward);
                ComItemNodeUtils.updateClientDrop(icon, drop, 0);
            }

            //进度
            {
                const updateProgress = () => {
                    SDMission.getMissionProgress(MyServer.sdPlayer, config, ITimer.getServerTime(), progress);
                    curv.string = StringUtils.getBigNumberShow(progress[0]);
                    maxv.string = StringUtils.getBigNumberShow(progress[1]);
                    curv.node.color = progress[0] >= progress[1] ? cc.Color.GREEN : cc.Color.RED;
                };

                updateProgress();
                ITimer.clearAll(curv.node);
                ITimer.frameLoop(30, curv.node, updateProgress);
            }
        };

        updateMainLine();
        ITimer.frameLoop(60, main, updateMainLine);
    }

    /**
    * 按钮
    * @param node 
    */
    private initBtns(node: cc.Node) {
        let sdp = MyServer.sdPlayer;

        //世界地图
        {
            const btn = NodeUtils.getChildByName(node, 'btn_world_map');
            const lockID = E_FunctionUnLockId.worldmap;
            LockFunctionUtils.listenUnLockState(sdp, btn, lockID, lockType.hide);
            const cb = () => {
                WndHangup.open();
            };
            Button.addDefaultListener(btn, () => {
                LockFunctionUtils.isShowLockTips(lockID, cb);
            });
        }

        //任务
        {
            const btn = NodeUtils.getChildByName(node, 'btn_world_task');
            const event = [E_RedEvent.RedPoint_Mission_Update];
            RedSpot.addRedPoint(btn, event, RED_TYPE.common);
            const lockID = E_FunctionUnLockId.dailyTask;
            LockFunctionUtils.listenUnLockState(sdp, btn, lockID, lockType.hide);
            const cb = () => {
                WndMissionDaily.open();
            };
            Button.addDefaultListener(btn, () => {
                LockFunctionUtils.isShowLockTips(lockID, cb);
            });
        }

        //商店
        {
            // const btn = NodeUtils.getChildByName(node, 'btn_world_shop');
            // let lockID = E_FunctionUnLockId.shop;
            // LockFunctionUtils.listenUnLockState(sdp, btn, lockID, lockType.hide);
            // Button.addDefaultListener(btn, () => {
            //     let cb = () => {
            //         WndShop.open(E_SHOP_TYPE.Market);
            //     }
            //     LockFunctionUtils.isShowLockTips(lockID, cb);
            // });
        }

        //神秘商店
        {
            const btn = NodeUtils.getChildByName(node, 'btn_mysteryShop');
            btn.children[0].getComponent(cc.Label).string = LanguageUtils.getV(1712);
            let timeLb = btn.children[1].getComponent(cc.Label);
            let player = MyServer.sdPlayer;
            let events = SDRandomEvent.getEventListByType(player, E_RandomEventType.MysticalShop);
            btn.active = events.length > 0;
            IAsync.on(RandomEventItem.EVENT_ID, btn, (state: boolean) => {
                events = SDRandomEvent.getEventListByType(player, E_RandomEventType.MysticalShop);
            });
            ITimer.frameLoop(10, btn, () => {
                let time = shopTool.getMysteryRemainTime(events[0]);
                if (time >= 0) {
                    timeLb.string = TimerUtils.getTimeDesc(time, 2);;
                }
                btn.active = time > 0;

            })
            Button.addDefaultListener(btn, () => {
                WndMysteryShop.open(E_ShopId.Mystery);
            });
        }

        //委托任务详情
        {
            //WndRandomEventCoinGuide.open(CDRandomEvent.getData(32));
            const btn = NodeUtils.getChildByName(node, 'btn_delegates');
            const state = NodeUtils.getChildByName(btn, 'state_num');
            const red = NodeUtils.getChildByName(btn, 'red');
            btn.active = false;
            let missionID = null;
            Button.addDefaultListener(btn, () => {
                WndDelegatesDetail.open();
            });
            IAsync.on(RandomEventMission.EVENT_ID, btn, (state: boolean) => {
                let RandomEventItem = DelegatesTool.getRandomEventItem();
                missionID = RandomEventItem ? RandomEventItem[0].randomMissionConfigId : -1;
                btn.active = missionID > 0;
            });
            const updateState = () => {
                if (btn.active && missionID > 0) {
                    btn.children[0].getComponent(cc.Label).string = LanguageUtils.getV(1701);
                    const nowTime = ITimer.getServerTime();
                    let isComp = SDMission.isMissionComplete(sdp, missionID, nowTime);
                    red.active = isComp;
                    if (isComp) {
                        state.getComponent(cc.RichText).string = LanguageUtils.getV(1716);
                        state.color = cc.Color.GREEN;
                    } 
                    else {
                        let content = DelegatesTool.getReqContent(sdp, missionID);
                        state.getComponent(cc.RichText).string = content;
                    }
                }
            };
            ITimer.frameLoop(10, btn, updateState);
        }

        //邮件
        {
            const btn = NodeUtils.getChildByName(node, 'btn_world_mail');
            RedSpot.addRedPoint(btn, [E_RedEvent.RedPoint_Mail_Update], RED_TYPE.common);
            const lockID = E_FunctionUnLockId.mail;
            LockFunctionUtils.listenUnLockState(sdp, btn, lockID, lockType.hide);
            const cb = () => {
                WndMail.open();
            };
            Button.addDefaultListener(btn, () => {
                LockFunctionUtils.isShowLockTips(lockID, cb);
            });
        }
        
        //签到
        {
            const btn = NodeUtils.getChildByName(node, 'btn_world_sign');
            RedSpot.addRedPoint(btn, [E_RedEvent.RedPoint_SignIn_Update], RED_TYPE.common);
            const lockID = E_FunctionUnLockId.sign;
            LockFunctionUtils.listenUnLockState(sdp, btn, lockID, lockType.hide);
            const cb = () => {
                WndSignIn.open();
            };
            Button.addDefaultListener(btn, () => {
                LockFunctionUtils.isShowLockTips(lockID, cb);
            });
        }

        //在线奖励 与转盘
        {
            //转盘
            const btn_world_turntable = NodeUtils.getChildByName(node, 'btn_world_turntable');
            btn_world_turntable.active = false;
            Button.addDefaultListener(btn_world_turntable, () => {
                WndTurntable.open();
            });

            //在线奖励
            let list: CDMission[] = [];
            let player = MyServer.sdPlayer;
            MissionUtils.doingUpdateGroupList2(list, E_MissionType.Daily, E_MissionGroup.OnLine, 0);
            //排序
            MissionUtils.sortMission(list);

            const btn = NodeUtils.getChildByName(node, 'btn_world_onLineRe');
            RedSpot.addRedPoint(btn, [E_RedEvent.RedPoint_WndOnLineReward_Update], RED_TYPE.common);
            let word = NodeUtils.getChildByName(btn, 'youjian_lab');
            
            /**获取当前没领过的在线奖励任务 */
            const getRunDt = (): CDMission => {
                for (let i = 0; i < list.length; ++i) {
                    const rewarded = SDMission.isRewardGetted(player, list[i].id);
                    if (!rewarded) {
                        return list[i];
                    }
                }
                btn.active = false;
                btn_world_turntable.active = true;
                ITimer.clear(btn, getRunDt);
                return null;
            };

            /**是否可以领取 */
            let isGet = false;
            const update = () => {
                isGet = false;
                const curData = getRunDt();
                if (!curData) {
                    return;
                }
                isGet = SDMission.isMissionComplete(player, curData.id, ITimer.getServerTime());
                if (isGet) {
                    word.getComponent(cc.Label).string = LanguageUtils.getV(603);
                }
                else {
                    word.getComponent(cc.Label).string = onlineRewardUtils.getTimeStr(curData);
                }
            };

            ITimer.frameLoop(10, btn, update);
            Button.addDefaultListener(btn, () => {
                if (isGet) {
                    const config = getRunDt();
                    if (config) {
                        MissionBtn.getReward(btn, config.id);
                        return;
                    }
                }
                WndOnLineReward.open();
            });
        }

        //新兵试炼
        {
            const btn_world_newRecruits = NodeUtils.getChildByName(node, 'btn_world_newRecruits');
            RedSpot.addRedPoint(btn_world_newRecruits, [E_RedEvent.RedPoint_NewRecruits_Update], RED_TYPE.common);
            newRecruitsTool.checkMissionComp(btn_world_newRecruits);
            btn_world_newRecruits.children[0].getComponent(cc.Label).string = LanguageUtils.getV(1301);
            let player = MyServer.sdPlayer;
            ITimer.frameLoop(10, btn_world_newRecruits, () => {
                let isopen = newRecruitsTool.isOpen(player);
                if (btn_world_newRecruits.active !== isopen) {
                    btn_world_newRecruits.active = isopen;
                }
            })
            Button.addDefaultListener(btn_world_newRecruits, () => {
                WndnewRecruits.open();
            });
        }

        //观影礼包
        {
            const btn_world_movie = NodeUtils.getChildByName(node, 'btn_world_movie');
            Button.addDefaultListener(btn_world_movie, () => {
                WndActivity.open(E_SHOP_TYPE.movieShop);
            });
        }

    }
}