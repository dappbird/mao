import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { Spine } from "../../api/nodes/Spine";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { Wnd } from "../../api/nodes/wnd/Wnd";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { ITimer } from "../../api/timer/ITimer";
import { E_GameMainPage } from "../../data/defines/E_GameMainPage";
import { E_TimeConfig } from "../../data/defs/com/E_TimeConfig";
import { E_FunctionUnLockId } from "../../data/defs/unlock/E_FunctionUnLockId";
import { MyServer } from "../../data/MyServer";
import { E_RedEvent, RedSpot, RED_TYPE } from "../../data/RedSpot";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { BattleTopLayer } from "../battle/BattleTopLayer";
import { BattleMainStage } from "../battle/types/BattleMainStage";
import { EquipLayer } from "../equip/EquipLayer";
import { EquipReforgeLayer } from "../equip/reforge/EquipReforgeLayer";
import { guideTool } from "../guide/guideTool";
import { triggerGuideTool } from "../guide/triggerGuideTool";
import { LotteryLayer } from "../lottery/LotteryLayer";
import { PetLayer } from "../pet/PetLayer";
import WndChangeName from "../setting/WndChangeName";
import { LockFunctionUtils, lockType } from "../utils/LockFunctionUtils";
import { WorldLayer } from "../world/WorldLayer";



/**游戏主界面 */
export class WndGameMain extends Wnd {
    /**当前打开索引 */
    public static curOpenPageIndex = -1;
    /**各层界面 */
    protected pageLayerList: cc.Node[] = null;
    /**底下五按钮 */
    protected bottomBtns: cc.Node[] = [];
    /**计数-用来防止异步出错 */
    protected pageOpenId = 0;
    /**防止连续点击按钮 */
    protected isCanOpen = true;

    protected constructor() {
        super();

        this.pageLayerList = new Array<cc.Node>(E_GameMainPage.EnumCount);

        this.width = WndMgr.getScreenWidth();
        this.height = WndMgr.getScreenHeight();
        NodeUtils.addDefaultWidget(this);
        let node = new cc.Node();
        node.addComponent(cc.Sprite);
        node.width = this.width;
        node.height = this.height;
        NodeUtils.addDefaultWidget(node);
        node.zIndex = cc.macro.MAX_ZINDEX;
        node.parent = this.parent;
        this.addClickEff(node);
    }


    /**点击特效 */
    private addClickEff(root: cc.Node) {
        /**点击对象池 */
        let nodePool: cc.NodePool = new cc.NodePool();
        /**添加特效 */
        let addSpine = (pos: cc.Vec2, sp: Spine) => {
            if (!sp) {
                return;
            }
            sp.scale = 0.4;
            root.addChild(sp);
            sp.setPosition(pos.x, pos.y);
            sp.play('dihuo', false, 1, true);
            sp.onceAutoHold(() => {
                nodePool.put(sp);
            }, 0, false);

        }
        Button.addDefaultListener(this, null, cc.Button.Transition.SPRITE, (e) => {
            //获取当前点击的全局坐标
            let temp = e.getLocation();
            //获取当前点击的局部坐标
            let tempClick = root.convertToNodeSpaceAR(temp)
            if (nodePool.size() > 0) {
                let newSpine = nodePool.get() as Spine;
                addSpine(tempClick, newSpine);
            }
            else {
                Spine.createAsync('dianji/dianji', (sp: Spine) => {
                    if (!sp) {
                        return;
                    }
                    addSpine(tempClick, sp);
                }, root);
            }
        });
    }


    public destroy(): boolean {
        WndGameMain.curOpenPageIndex = -1;
        return super.destroy();
    }


    public init(): void {

        this.fullScreen = false;
        this.wndAutoMask = false;

        this.openPage(E_GameMainPage.Battle);
        Loader.loadRes('prefabs/ui/bottom', cc.Prefab, (err: any, res: cc.Prefab) => {
            if (this.destroyed) {
                return;
            }
            const node = NodeUtils.instantiate(res);
            this.addChildAtOrder(node, 100);
            //分类初始化
            this.initBottom(node);
            guideTool.init();
            triggerGuideTool.init();
            this.changeName();
            //WndActivity.open();

        });
    }

    //改名弹窗
    private changeName() {
        // let lastLogoutTime = MyServer.sdPlayer.playerInfo.lastLogoutTime;
        let guideIdx = +MyServer.sdPlayer.clientStorage.getInfo(guideTool.guideIdxStorageIdx)
        let isFirstGuide = !guideIdx;
        if (isFirstGuide) {
            WndChangeName.open(true);
        }
    }


    /**
     * 打开指定页面
     * @param pageIdx 
     * @returns 
     */
    private openPage(pageIdx: E_GameMainPage): void {
        const list = this.pageLayerList;
        let layer = list[pageIdx];

        this.isCanOpen = false;

        if (WndGameMain.curOpenPageIndex === pageIdx) {
            if (layer) {
                this.isCanOpen = true;
                return;
            }
        }

        if (layer) {
            if (pageIdx === E_GameMainPage.Battle) {
                this.reInMainBattle();
            }
            layer.active = true;
            this.closePage(pageIdx);
            this.isCanOpen = true;
            return;
        }

        const openId = ++this.pageOpenId;
        const cb = () => {
            if (openId === this.pageOpenId) {
                this.closePage(pageIdx);
                if (!this.fullScreen) {
                    ITimer.once(E_TimeConfig.Second, this, () => {
                        this.fullScreen = true;
                        WndMgr.update(true);
                    });
                }
            }
            this.isCanOpen = true;
        };

        switch (pageIdx) {
            case E_GameMainPage.World:
                layer = new WorldLayer(cb);
                break;

            case E_GameMainPage.Hero:
                layer = new EquipLayer(cb);
                break;

            case E_GameMainPage.Battle:
                {
                    layer = new BattleMainStage(cb);
                    BattleTopLayer.create(this, (layer as BattleMainStage).battleLogic);
                }
                break;

            case E_GameMainPage.Furnace:
                layer = new EquipReforgeLayer(cb);
                break;

            case E_GameMainPage.Pet:
                layer = new PetLayer(cb);
                break;

            case E_GameMainPage.Lottery:
                layer = new LotteryLayer(cb);
                break;

            default:
                this.closePage(pageIdx);
                return;
        }

        //添加进场景
        list[pageIdx] = layer;
        this.addChildAtOrder(layer, 1);
    }


    /**
     * 关闭指定页面
     * @param newOpenIndex 
     */
    private closePage(newOpenIndex: E_GameMainPage): void {

        if (this.destroyed) {
            return;
        }

        const cidx = WndGameMain.curOpenPageIndex;
        WndGameMain.curOpenPageIndex = newOpenIndex;
        this.updatePageButtonSize(newOpenIndex);

        //之前界面释放或关闭
        if (cidx >= 0) {
            const list = this.pageLayerList;
            const layer = list[cidx];
            if (layer) {
                layer.active = false;
                // if (cidx === E_GameMainPage.Battle) {
                //     layer.active = false;
                // }
                // else {
                //     layer.destroy();
                //     list[cidx] = null;
                // }
            }
        }
    }


    /**
     * 更新页面按钮大小
     */
    protected updatePageButtonSize(idx: number): void {
        const btns = this.bottomBtns;
        for (let i = 0, len = btns.length; i < len; i++) {
            const scale = i === idx ? 1.2 : 1;
            const cs = btns[i].scale;
            cc.Tween.stopAllByTarget(btns[i]);
            if (cs !== scale) {
                cc.tween(btns[i]).to(Math.abs(scale - cs) / 0.2 * 0.3, { scale: scale }, { easing: 'sineOut' }).start();
            }
        }
    }


    /**
    * 初始化ui
    * @param node 
    */
    private initBottom(node: cc.Node): void {
        const btns = this.bottomBtns;
        const len = E_GameMainPage.EnumCount;
        const offsetIdx = node.childrenCount - len;
        const sdp = MyServer.sdPlayer;
        //解锁ID列表
        const unLockIDList: E_FunctionUnLockId[] = [
            E_FunctionUnLockId.worldEnter,
            E_FunctionUnLockId.heroEnter,
            E_FunctionUnLockId.battle,
            E_FunctionUnLockId.reforgeEnter,
            E_FunctionUnLockId.petEnter,
            E_FunctionUnLockId.lotteryEnter
        ];
        //红点事件列表
        const redSpotEventList: E_RedEvent[] = [
            E_RedEvent.RedPoint_World_Update,
            E_RedEvent.RedPoint_Hero_Update,
            null,
            null,
            E_RedEvent.RedPoint_Pet_Update,
            null
        ];
        let btnList: cc.Node[] = [];
        for (let i = 0; i < len; i++) {
            const btn = btns[i] = node.children[i + offsetIdx];
            btn.name = 'guide_' + btn.name;
            btnList.push(btn);
            btn.getComponent(cc.Button).transition = cc.Button.Transition.COLOR;
            let lockID = unLockIDList[i];
            if (lockID > 0) {
                LockFunctionUtils.listenUnLockState(sdp, btn, lockID, lockType.gray);
            }
            RedSpot.addRedPoint(btn, [redSpotEventList[i]], RED_TYPE.exclamation);
            this.showSpine(i, btn);
            btn.children[0].zIndex = 2;
            Button.addDefaultListener(btn, () => {
                if (WndGameMain.curOpenPageIndex === i) {
                    return;
                }
                this.showSpine(i, btn, btnList);
                let cb = () => {
                    if (this.isCanOpen) {
                        this.openPage(i);
                    }
                }
                LockFunctionUtils.isShowLockTips(lockID, cb);
            }, cc.Button.Transition.NONE);
        }

        //监听
        IAsync.on(IAsync.getEventId(E_AsyncEvent.GameSceneOpenPage), node, (idx: E_GameMainPage) => {
            this.openPage(idx);
            this.showSpine(idx, null, btnList);
        });

        this.updatePageButtonSize(E_GameMainPage.Battle);
    }

    /**按钮待机特效 */
    private showSpine(idx: number, btn: cc.Node, btnList?: cc.Node[]) {

        if (btnList) {
            for (let i = 0; i < btnList.length; ++i) {
                let spine = btnList[i].getChildByName('sp') as Spine;
                if (idx === i) {
                    let name = spine.getActionName(0);
                    spine.play(name, true, 1, true);
                } else {
                    let name = spine.getActionName(1);
                    spine.play(name, true, 1, true);
                }
            }
            return;
        }

        let addBtnSpine = (root: cc.Node, url: string) => {
            Spine.createAsync(url, (sp: Spine) => {
                if (!sp) {
                    return;
                }
                sp.name = 'sp';
                sp.zIndex = 1;
                root.addChild(sp);
                let name = sp.getActionName(1);
                if (idx === E_GameMainPage.Battle) {
                    name = sp.getActionName(0);
                }
                sp.play(name, true);
            }, root);
        }
        if (idx === E_GameMainPage.Battle) {
            addBtnSpine(btn, 'ui_zhandou/ui_zhandou');
        } else if (idx === E_GameMainPage.World) {
            addBtnSpine(btn, 'ui_shijie/ui_shijie');
        } else if (idx === E_GameMainPage.Furnace) {
            addBtnSpine(btn, 'ui_ronglu/ui_ronglu');
        } else if (idx === E_GameMainPage.Hero) {
            addBtnSpine(btn, 'ui_yingxiong/ui_yingxiong');
        } else if (idx === E_GameMainPage.Lottery) {
            addBtnSpine(btn, 'ui_zhaohuan/ui_zhaohuan');
        } else if (idx === E_GameMainPage.Pet) {
            addBtnSpine(btn, 'ui_chongwu/ui_chongwu');
        }
    }


    /**重新回到主线战斗 */
    private reInMainBattle(): void {
        // WndMgr.clear();
        // WndGameMain.open();
        // return;
        // console.log('当前自动图集数 = ' + cc.dynamicAtlasManager.atlasCount);
    }


}