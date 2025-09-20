import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { MathUtils } from "../../api/math/MathUtils";
import { Button } from "../../api/nodes/button/Button";
import { Spine } from "../../api/nodes/Spine";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { Tween } from "../../api/tween/Tween";
import { ApiUtils } from "../../api/utils/ApiUtils";
import { StringUtils } from "../../api/utils/StringUtils";
import { E_TimeConfig } from "../../data/defs/com/E_TimeConfig";
import { E_RandomEventGlobal } from "../../data/defs/random_event/E_RandomEventGlobal";
import { E_RandomEventStatus } from "../../data/defs/random_event/E_RandomEventStatus";
import { E_RandomEventType } from "../../data/defs/random_event/E_RandomEventType";
import { E_ShopId } from "../../data/defs/shop/E_ShopId";
import { E_FunctionUnLockId } from "../../data/defs/unlock/E_FunctionUnLockId";
import { CDItem } from "../../data/excel/CDItem";
import { CDRandomEvent } from "../../data/excel/CDRandomEvent";
import { CDRandomEventGlobal } from "../../data/excel/CDRandomEventGlobal";
import { MyServer } from "../../data/MyServer";
import { E_RedEvent, RedSpot, RED_TYPE } from "../../data/RedSpot";
import { SDHandUp } from "../../data/server/SDHangUp";
import { SDRandomEvent } from "../../data/server/SDRandomEvent";
import { E_RandomEvent, RandomEvent } from "../../data/struct/RandomEvent";
import { RandomEventItem } from "../../data/struct/RandomEventItem";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { E_Proto } from "../../proto/E_Proto";
import { Proto } from "../../proto/Proto";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { WndChat } from "../chat/WndChat";
import { WndChatTool } from "../chat/WndChatTool";
import { SuspendTip } from "../com/SuspendTip";
import { WndConfirmDialog } from "../com/WndConfirmDialog";
import { WndRuleTips } from "../com/WndRuleTips";
import { WndDelegatesMain } from "../delegates/WndDelegatesMain";
import { guideTool } from "../guide/guideTool";
import { WndhandUpReward } from "../handUpReward/WndhandUpReward";
import { WndrandomEventBuffDiag } from "../randomEventCoinGuide/WndrandomEventBuffDiag";
import { WndMysteryShop } from "../shop/WndMysteryShop";
import { LockFunctionUtils, lockType } from "../utils/LockFunctionUtils";
import { WndRandomEventGetReward } from "./WndRandomEventGetReward";

/**
 * 随机事件
 */
export class RandomEventLayer extends cc.Node {

    /**预制节点 */
    protected prefabNode: cc.Node;

    public constructor() {
        super();
        this.width = WndMgr.getScreenWidth();
        this.height = WndMgr.getScreenHeight();
        NodeUtils.addDefaultWidget(this);
        Loader.loadRes('prefabs/main/random_event', cc.Prefab, (err: any, res: cc.Prefab) => {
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

        //挂机奖励
        {
            const btn = NodeUtils.getChildByName(node, 'btn_world_handUpReward');
            const time = NodeUtils.getChildByName(node, 'time');
            RedSpot.addRedPoint(btn, [E_RedEvent.RedPoint_HandUpReward_Update], RED_TYPE.common);
            LockFunctionUtils.listenUnLockState(MyServer.sdPlayer, btn, E_FunctionUnLockId.handUpReward, lockType.gray);
            let spine: Spine = null;
            Spine.createAsync('baoxiangguang/baoxiangguang', (sp: Spine) => {
                if (!sp) {
                    return;
                }
                sp.zIndex = 1;
                sp.name = 'sp';
                sp.active = false;
                btn.addChild(sp);
                sp.play('baoxiangguang', true);
                spine = sp;

            }, btn);
            Button.addDefaultListener(btn, () => {
                let cb = () => {
                    WndhandUpReward.open();
                }
                LockFunctionUtils.isShowLockTips(E_FunctionUnLockId.handUpReward, cb);

            });
            let sdp = MyServer.sdPlayer;
            let stateSet = (state) => {
                for (let i = 0; i < btn.children.length - 1; ++i) {
                    if (i <= 2) {
                        btn.children[i].active = i === state;
                    }
                }
            }
            ITimer.frameLoop(1, btn, () => {
                let handTime = SDHandUp.getHangUpTime(sdp);
                let hour = Math.floor(handTime / 1000 / (60 * 60));
                time.getComponent(cc.Label).string = TimerUtils.getTimeDesc(handTime, 1);
                if (hour >= 12) {
                    time.getComponent(cc.Label).string = LanguageUtils.getV(1007);
                    if (spine && (spine.active == false)) {
                        spine.active = true;
                    }
                    //ITimer.clearAll(btn);
                } else {
                    if (spine) {
                        spine.active = false;
                    }
                }
                if (hour <= 1) {
                    stateSet(0);
                } else if (hour > 1 && hour <= 6) {
                    stateSet(1);
                } else if (hour > 6 && hour <= 12) {
                    stateSet(2);
                }
            })
        }
        /**聊天 */
        {
            const btn_chat = NodeUtils.getChildByName(node, 'btn_chat');
            let chatContent = NodeUtils.getChildByName(btn_chat, 'chatContent');
            WndChatTool.setMainChatStates(chatContent);
            Button.addDefaultListener(btn_chat, () => {
                WndChat.open();
            });

        }

        //提示按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_tip');
            Button.addDefaultListener(btn, () => {
                WndRuleTips.open(LanguageUtils.getV(700017));

                //TODO
                // Proto.reqTrialTowerRank(0, 10, true);
            });
        }

        //刷新按钮
        {
            const useNum = 20;
            const itemID = CDRandomEventGlobal.getData(E_RandomEventGlobal.RefreshItemID).value;
            const btn = NodeUtils.getChildByName(node, 'btn_refresh');
            Button.addDefaultListener(btn, () => {
                this.refresh(itemID, useNum);
            });
            const update = () => {
                btn.gray = useNum > MyServer.sdPlayer.getItemNum(itemID);
            }
            update();
            IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), node, (k: number) => {
                if (k === itemID) {
                    update();
                }
            });
        }


        //快刷数量
        {
            const label = NodeUtils.getChildByName(node, 'quick_num').getComponent(cc.Label);
            const update = () => {
                label.string = StringUtils.getBigNumberShow(MyServer.sdPlayer.randomEvent.quickRefreshCount);
            }
            update();
            IAsync.on(RandomEvent.EVENT_ID, node, (k: E_RandomEvent) => {
                if (k === E_RandomEvent.QUICK_REFRESH_COUNT) {
                    update();
                }
            });
        }

        //慢刷数量
        {
            const label = NodeUtils.getChildByName(node, 'slow_num').getComponent(cc.Label);
            const update = () => {
                label.string = StringUtils.getBigNumberShow(MyServer.sdPlayer.randomEvent.slowRefreshCount);
            }
            update();
            IAsync.on(RandomEvent.EVENT_ID, node, (k: E_RandomEvent) => {
                if (k === E_RandomEvent.SLOW_REFRESH_COUNT) {
                    update();
                }
            });
        }

        this.updateLoopCheck();

        const prefab = NodeUtils.getChildByName(node, 'event_info');
        prefab.active = false;
        let canClick = true;
        //3事件
        for (let i = 0; i < 3; i++) {
            const parent = NodeUtils.getChildByName(node, 'pos_' + i);
            const info = NodeUtils.instantiate(prefab);
            info.x = 0;
            info.y = 0;
            info.zIndex = 1;
            parent.addChild(info);

            const update = () => {
                const re = MyServer.sdPlayer.randomEvent;
                const eventID = re.getV(i + E_RandomEvent.POS_1_EVENT_ID);
                const event = re.getEvent(eventID);
                const children = info.children;
                const timeout = NodeUtils.getChildByName(children[0], 'timeout');

                ITimer.clearAll(timeout);
                children[0].active = false;
                children[1].active = false;

                if (!event) {
                    children[0].scaleX = 1;
                    timeout.active = false;
                    return;
                }

                const status = event.status;
                if (status === E_RandomEventStatus.Lock) {
                    children[0].scaleX = 1;
                    children[0].active = true;
                    timeout.active = false;
                    return;
                }

                if (status === E_RandomEventStatus.Refresh) {
                    children[0].scaleX = 1;
                    children[0].active = true;
                    timeout.active = true;
                    const label = timeout.getComponent(cc.Label);
                    const updateTime = () => {
                        const left = event.refreshTime - ITimer.getServerTime();
                        label.string = TimerUtils.getTimeDesc(left, 2);
                    };
                    updateTime();
                    ITimer.loop(E_TimeConfig.Second, timeout, updateTime);
                    return;
                }

                //显示详细信息
                const activeInfo = children[1];
                activeInfo.active = true;
                activeInfo.scaleX = 1;
                children[0].scaleX = 0;
                const config = CDRandomEvent.getData(event.configId);
                {
                    let guideName = guideTool.getGuideBtnNameByIdx(1);
                    let icon = NodeUtils.getChildByName(activeInfo, 'event_icon');
                    let buffName = NodeUtils.getChildByName(activeInfo, 'buff_name');
                    icon = icon ? icon : NodeUtils.getChildByName(activeInfo, guideName);
                    if (i === 0 && icon.name !== guideName) {
                        icon.name = guideTool.getGuideBtnNameByIdx(1);
                    }

                    Button.removeDefaultListener(icon);
                    if (status === E_RandomEventStatus.Ready) {
                        Button.addDefaultListener(icon, () => {
                            if (!canClick) {
                                return;
                            }
                            canClick = false;
                            let name = LanguageUtils.getV(config.name);
                            buffName.getComponent(cc.Label).string = name;
                            let color = new cc.Color().fromHEX('fff600');
                            if (config.textType === 1) {
                                color = new cc.Color().fromHEX('67ff24');
                            } else if (config.textType === 2) {
                                color = new cc.Color().fromHEX('ff0e30');
                            }
                            buffName.color = color;
                            buffName.parent.active = true;
                            // if (config.eventType !== E_RandomEventType.BattleBuff) {
                            //     SuspendTip.add(name);
                            // }
                            cc.tween(buffName.parent)
                                .to(1, { y: 100 })
                                .call(() => {
                                    buffName.parent.active = false;
                                    buffName.parent.y = 0;
                                })
                                .start();
                            Spine.createAsync('fanpaiguang/fanpaiguang', (sp: Spine) => {
                                if (!sp) {
                                    return;
                                }
                                sp.zIndex = 1;
                                sp.name = 'sp';
                                icon.parent.addChild(sp);
                                sp.x = icon.x;
                                sp.y = icon.y;
                                sp.play('fanpaiguang', false);
                                sp.onceAutoHold(() => {
                                    this.action(children[0], children[1], () => {
                                        this.setEventActive(eventID, config);
                                        timeout.active = true;
                                    });
                                    canClick = true;

                                }, 0, true);

                            }, icon);
                        }, cc.Button.Transition.COLOR);
                    }
                    Loader.loadDynamicSprite(icon, 'com_res/random_event/' + config.icon);
                }

                {
                    const label = NodeUtils.getChildByName(activeInfo, 'name_label').getComponent(cc.Label);
                    if (config) {
                        label.string = LanguageUtils.getV(config.name);
                    }
                    else {
                        label.string = '神秘事件';
                    }
                }
                {
                    const label = NodeUtils.getChildByName(activeInfo, 'desc_label').getComponent(cc.Label);
                    if (config) {
                        label.string = LanguageUtils.getV(config.desc);
                    }
                    else {
                        label.string = '无法解释的神秘';
                    }
                }
            };

            const lateu = () => {
                ITimer.callLater(parent, update);
            };
            lateu();
            IAsync.on(RandomEvent.EVENT_ID, node, lateu);
            IAsync.on(RandomEventItem.EVENT_ID, node, lateu);
            IAsync.on(Proto.getEventID(E_Proto.RandomEventActive), node, lateu);
        }
    }

    //翻牌效果
    private action(refreshNode, activeNode, cb) {
        cc.tween(activeNode)
            .to(0.15, { scaleX: 0 })
            .call(() => {
                cc.tween(refreshNode)
                    .to(0.3, { scaleX: 1 })
                    .call(cb)
                    .start()
            })
            .start();
    }


    /**
     * 定时刷新事件
     */
    protected updateLoopCheck(): void {
        let retry = 0;
        const listenUpdate = (code: number) => {
            if (code === 0) {
                retry = 0;
            }
            else {
                retry++;
            }
            update();
            return true;
        };

        const doReqUpdate = () => {
            IAsync.on(Proto.reqRandomEventUpdate(), this, listenUpdate);
        };

        const update = () => {
            const now = ITimer.getServerTime();
            const serverTime = MyServer.sdPlayer.randomEvent.nextCheckTime;
            const time = serverTime - now;
            const delay = MathUtils.clamp(E_TimeConfig.Second * 2 * retry + time, 32, E_TimeConfig.Second * 30);
            ITimer.once(delay, this, doReqUpdate);
        };

        update();
        IAsync.on(Proto.reqRandomEventUpdate(), this, listenUpdate);  //立即更新一次

        IAsync.on(RandomEvent.EVENT_ID, this, (k: E_RandomEvent) => {
            if (k === E_RandomEvent.NEXT_CHECK_TIME) {
                update();
            }
        });
    }


    /**
     * 刷新
     * @param itemID 
     * @param useNum 
     * @returns 
     */
    protected refresh(itemID: number, useNum: number): void {
        const itemConfig = CDItem.getData(itemID);
        if (!itemConfig) {
            SuspendTip.add('找不到刷新道具配置信息');
            return;
        }

        const itemName = LanguageUtils.getV(itemConfig.name);
        let itemNum = MyServer.sdPlayer.getItemNum(itemID);
        const v = '点击确认使用' + useNum + '个' + itemName + '立即刷新所有事件，当前拥有' + itemName + ':' + StringUtils.getBigNumberShow(itemNum);
        WndConfirmDialog.open('刷新所有事件', v, (code: number) => {
            if (1 === code) {
                IAsync.on(Proto.reqRandomEventRefresh(), this, (code: number) => {
                    if (0 === code) {
                        // SuspendTip.add('刷新成功');
                    }
                    return true;
                });
            }
        });
    }


    /**
     * 使生效
     * @param eventID 
     */
    protected setEventActive(eventID: number, config: CDRandomEvent): void {
        IAsync.on(Proto.reqRandomEventActive(eventID), this, (code: number, info: any[]) => {
            if (0 === code) {
                if (info) {
                    switch (info[0]) {
                        //掉落
                        case E_RandomEventType.Drop:
                            WndRandomEventGetReward.open(info[1]);
                            break;
                        //小玩法 点击获得奖励
                        case E_RandomEventType.Game:
                            //todo战斗表现还没有
                            // WndRandomEventCoinGuide.open(config);
                            break;
                        case E_RandomEventType.BattleBuff:
                            WndrandomEventBuffDiag.open(config);
                            break;
                    }
                }
                if (config.eventType === E_RandomEventType.Task) {
                    WndDelegatesMain.open(eventID);
                } else if (config.eventType === E_RandomEventType.MysticalShop) {
                    let isOpen = SDRandomEvent.isRandomEventShopOpen(MyServer.sdPlayer, E_ShopId.Mystery);
                    if (isOpen) {
                        WndMysteryShop.open(E_ShopId.Mystery);
                    }
                } else if (config.eventType === E_RandomEventType.BattleBuff) {
                    WndrandomEventBuffDiag.open(config);
                }
            }

            switch (code) {
                case 1:
                    SuspendTip.add('找不到随机事件信息');
                    break;
                case 2:
                    SuspendTip.add('事件未完成刷新，请稍后再试！');
                    break;
                case 3:
                    SuspendTip.add('事件已锁定，请稍后再试！');
                    break;
                case 4:
                    SuspendTip.add('事件不可重复激活！');
                    break;
                default:
                    break;
            }
            if (1 === code || 4 === code) {
                Proto.reqRandomEventUpdate();
            }
            return true;
        });
    }
}