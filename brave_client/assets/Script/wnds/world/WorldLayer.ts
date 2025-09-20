
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { MyNode } from "../../api/nodes/MyNode";
import { Spine } from "../../api/nodes/Spine";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ApiUtils } from "../../api/utils/ApiUtils";
import { E_ShopId } from "../../data/defs/shop/E_ShopId";
import { E_FunctionUnLockId } from "../../data/defs/unlock/E_FunctionUnLockId";
import { MyServer } from "../../data/MyServer";
import { E_RedEvent, RedSpot, RED_TYPE } from "../../data/RedSpot";
import { WndArena } from "../arena/WndArena";
import { SuspendTip } from "../com/SuspendTip";
import { WndRank } from "../rank/WndRank";
import { E_SHOP_TYPE, WndShop } from "../shop/WndShop";
import { WndTrailTower } from "../trial_tower/WndTrialTower";
import { LockFunctionUtils, lockType } from "../utils/LockFunctionUtils";
import { WndWorldBoss } from "../world_boss/WndWorldBoss";
enum BTN_TYPE {
    trialTower,
    worldBoss,
    jingjichang,
    yuanzheng,
    rank,
    WanderingShop,

}

/**
 * 世界地图
 */
export class WorldLayer extends MyNode {

    /**入口名称 */
    private static readonly TITLES = [
        '试练塔',
        '世界Boss',
        '竞技场',
        '远征',
        '排行榜',
        '流浪商人',
    ];

    /**预制节点 */
    protected prefabNode: cc.Node = null;
    bg: cc.Node;

    /**
     * 
     * @param cb 构造函数
     */
    public constructor(cb: Function) {
        super();
        NodeUtils.addDefaultWidget(this);
        Loader.loadRes('prefabs/shijieditu/shijieditu', cc.Prefab, (err: any, res: cc.Prefab) => {
            if (ApiUtils.isDestroyed(this)) {
                return;
            }
            const node = NodeUtils.instantiate(res);
            this.addChildAtOrder(node, 1);
            cb && cb();

            //初始化ui
            this.prefabNode = node;
            this.initUI();
        });
    }


    /**初始化ui */
    protected initUI(): void {

        const locactions = NodeUtils.getChildByName(this.prefabNode, 'locactions');
        const chs = locactions.children;
        let lockID: number = null;
        let sdp = MyServer.sdPlayer;
        for (let i = 0, len = chs.length; i < len; i++) {
            const btn = chs[i];
            const word = btn.getComponentInChildren(cc.Label);
            word.string = WorldLayer.TITLES[i];
            //红点, 功能解锁
            let redOffset = cc.v2(-20, -10);
            let redType = RED_TYPE.common;
            if (i === BTN_TYPE.trialTower) {
                RedSpot.addRedPoint(btn.children[0], [E_RedEvent.RedPoint_TrialBox_Update], redType, false, null, redOffset);
                LockFunctionUtils.listenUnLockState(sdp, btn, E_FunctionUnLockId.trialTower, lockType.gray);
                btn.name = 'guide_trialTower';
            } else if (i === BTN_TYPE.worldBoss) {
                btn.name = 'guide_worldBoss';
                RedSpot.addRedPoint(btn.children[0], [E_RedEvent.RedPoint_WorldBoss_Update], redType, false, null, redOffset);
                LockFunctionUtils.listenUnLockState(sdp, btn, E_FunctionUnLockId.worldBoss, lockType.gray);
            }
            else if (i === BTN_TYPE.rank) {
                //RedSpot.addRedPoint(btn.children[0], [E_RedEvent.RedPoint_WorldBoss_Update], redType, false, null, redOffset);
                LockFunctionUtils.listenUnLockState(sdp, btn, E_FunctionUnLockId.rank, lockType.gray);
            }
            else if (i === BTN_TYPE.jingjichang) {
                btn.name = 'guide_Arena';
                //RedSpot.addRedPoint(btn.children[0], [E_RedEvent.RedPoint_WorldBoss_Update], redType, false, null, redOffset);
                LockFunctionUtils.listenUnLockState(sdp, btn, 205, lockType.gray);
            } else if (i === BTN_TYPE.WanderingShop) {
                LockFunctionUtils.listenUnLockState(sdp, btn, E_FunctionUnLockId.shop, lockType.gray);
                Spine.createAsync('liulangshangren/liulangshangren', (sp: Spine) => {
                    if (!sp) {
                        return;
                    }
                    sp.name = 'sp';
                    sp.scale = 1;
                    sp.y -= 100;
                    sp.x += 40;
                    btn.addChild(sp);
                    sp.play('liulangshangren', true);
                    //sp.onceAutoHold(null, null, true);
                }, btn);
            }

            Button.addDefaultListener(btn, () => {
                switch (i) {
                    case BTN_TYPE.trialTower: {
                        lockID = E_FunctionUnLockId.trialTower;
                        let cb = () => {
                            WndTrailTower.open();
                        }
                        LockFunctionUtils.isShowLockTips(lockID, cb);
                        break;
                    }

                    case BTN_TYPE.worldBoss: {
                        lockID = E_FunctionUnLockId.worldBoss;
                        let cb = () => {
                            WndWorldBoss.open();
                        }
                        LockFunctionUtils.isShowLockTips(lockID, cb);
                        break;
                    }

                    case BTN_TYPE.jingjichang: {
                        lockID = E_FunctionUnLockId.arena
                        let cb = () => {
                            WndArena.open();
                        }
                        LockFunctionUtils.isShowLockTips(lockID, cb);

                        break;
                    }

                    case BTN_TYPE.yuanzheng: {
                        SuspendTip.add('敬请期待');
                        break;
                    }
                    case BTN_TYPE.rank: {
                        lockID = E_FunctionUnLockId.rank;
                        let cb = () => {
                            WndRank.open();
                        }
                        LockFunctionUtils.isShowLockTips(lockID, cb);
                        break;
                    }
                    case BTN_TYPE.WanderingShop: {
                        lockID = E_FunctionUnLockId.shop;
                        let cb = () => {
                            WndShop.open(E_SHOP_TYPE.WanderingMerchant, E_ShopId.WanderingMerchant);
                        }
                        LockFunctionUtils.isShowLockTips(lockID, cb);
                        break;
                    }
                    default:
                        break;
                }
            });
            btn.getComponent(cc.Button).zoomScale = 1.1;
            if (i == 1) {
                this.worldBossAction(btn);
            }
        }
        this.draftingBg();

    }

    /**拖拽背景 */
    private draftingBg() {
        //拖动背景
        this.bg = this.prefabNode.getChildByName('bg');
        let cloud1 = NodeUtils.getChildByName(this.prefabNode, 'cloud01');
        let cloud2 = NodeUtils.getChildByName(this.prefabNode, 'cloud02');
        //动作
        cc.tween(cloud1).repeatForever(cc.tween().to(5, { opacity: 0 }).to(15, { opacity: 255 })).start();
        cc.tween(cloud2).repeatForever(cc.tween().to(7, { opacity: 0 }).to(20, { opacity: 255 })).start();
        let cloudAction1 = this.cloudAction(cloud1, 4, 10, 40);
        let cloudAction2 = this.cloudAction(cloud2, 5, 10, 80);

        let _onTouchStart = () => {
            cloudAction2.stop();
            cloudAction1.stop();
        }

        let _onTouchMove = (e) => {
            let limitX = (this.bg.getContentSize().width - cc.winSize.width) / 2;
            let limitY = (this.bg.getContentSize().height - cc.winSize.height) / 2;
            let nextPos = this.bg.getPosition().add(e.getDelta())
            if ((nextPos.x > limitX)) {
                this.bg.setPosition(limitX, this.bg.y)
                return;
            }
            if (nextPos.x < -limitX) {
                this.bg.setPosition(-limitX, this.bg.y)
                return;
            }
            if ((nextPos.y > limitY)) {
                this.bg.setPosition(this.bg.x, limitY)
                return;
            }
            if (nextPos.y < -limitY) {
                this.bg.setPosition(this.bg.x, -limitY)
                return;
            }
            this.bg.setPosition(nextPos);
            cloud1.setPosition(cloud1.getPosition().subtract(e.getDelta()))
            cloud2.setPosition(cloud2.getPosition().subtract(e.getDelta()))
        }

        let _onTouchEnd = () => {
            cloudAction2.start();
            cloudAction1.start();
        }
        Button.addDefaultListener(this.bg, null, cc.Button.Transition.SPRITE, _onTouchStart, _onTouchMove, _onTouchEnd, null);
    }
    //云彩动画
    private cloudAction(node: cc.Node, opacityTime: number, moveTime: number, moveNum: number) {
        cc.tween(node).repeatForever(cc.tween().to(opacityTime, { opacity: 0 }).to(moveTime, { opacity: 255 })).start();
        let cloudAction = cc.tween(node)
            .repeatForever(
                cc.tween(node)
                    .by(10, { x: moveNum })
                    .by(10, { x: -moveNum })
            )
            .start()
        return cloudAction;
    }

    //世界boss动画
    private worldBossAction(btn: cc.Node) {
        let spine: Spine = null;
        Spine.createAsync('shijieboss/shijieboss', (sp: Spine) => {
            if (sp) {
                spine = sp;
                btn.addChild(spine);
                spine.play('shijieboss', true);
            }
        }, btn)
    }
}