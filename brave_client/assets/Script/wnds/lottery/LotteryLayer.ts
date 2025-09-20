import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { ApiUtils } from "../../api/utils/ApiUtils";
import { E_FunctionUnLockId } from "../../data/defs/unlock/E_FunctionUnLockId";
import { CDActivity } from "../../data/excel/CDActivity";
import { CDLotteryList } from "../../data/excel/CDLotteryList";
import { MyServer } from "../../data/MyServer";
import { SDActivity } from "../../data/server/SDActivity";
import { E_PlayerInfo, PlayerInfo } from "../../data/struct/PlayerInfo";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { SuspendTip } from "../com/SuspendTip";
import { guideTool } from "../guide/guideTool";
import { LockFunctionUtils, lockType } from "../utils/LockFunctionUtils";
import { LotteryPage } from "./LotteryPage";



/**
 * 抽卡界面
 */
export class LotteryLayer extends cc.Node {

    /**预制节点 */
    protected prefabNode: cc.Node = null;

    /**
    * 构造
    * @param cb 
    */
    public constructor(cb: Function) {
        super();
        NodeUtils.addDefaultWidget(this);
        Loader.loadRes('prefabs/lottery/lottery_main', cc.Prefab, (err: any, res: cc.Prefab) => {
            if (ApiUtils.isDestroyed(this)) {
                return;
            }
            const node = NodeUtils.instantiate(res);
            node.zIndex = 1;
            this.addChild(node);
            cb && cb();

            //初始化ui
            this.prefabNode = node;
            this.initUI(node);
        });
    }


    /**初始化ui */
    protected initUI(node: cc.Node): void {
        const chooseConfigs: CDLotteryList[] = [];
        const scrollRoot = NodeUtils.getChildByName(node, 'scroll_view_root');
        const prefab = NodeUtils.getChildByName(node, 'btn_list');
        const unLockIDList: E_FunctionUnLockId[] = [E_FunctionUnLockId.lotterycoin, E_FunctionUnLockId.lotterydiamond,
        E_FunctionUnLockId.lotterypet]
        //初次列表
        const updateList = () => {
            const vs = CDLotteryList.datas.getValues();
            for (let i = 0, len = vs.length; i < len; i++) {
                const config = vs[i];
                if (config.activityID > 0 && !SDActivity.isOpen(MyServer.sdPlayer, config.activityID)) {
                    continue;
                }
                if (config.fuctionUnlock > 0 && !SDActivity.isOpen(MyServer.sdPlayer, config.fuctionUnlock)) {
                    continue;
                }
                chooseConfigs.push(config);
            }
        };
        updateList();

        //开始创建列表
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < chooseConfigs.length) {
                typeID[0] = 1;
                typeID[1] = chooseConfigs[idx].id;
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        };

        const updateCell = (type: number, id: number, cell: cc.Node, cellIdx: number) => {
            if (cellIdx === 0) {
                cell.children[0].name = guideTool.getGuideBtnNameByIdx(4);
            }
            const config = CDLotteryList.getData(id);
            if (!config) {
                return;
            }
            //icon
            if (config.banner && +config.banner > 0) {
                Loader.loadDynamicSprite(cell.children[0], 'com_res/lottery/list/banner_' + config.banner);
            }
            else {
                Loader.loadDynamicSprite(cell.children[0], 'com_res/lottery/list/banner_' + config.showType);   //默认图标
            }

            const activeConfig = config.activityID > 0 ? CDActivity.getData(config.activityID) : null;

            //限时标志
            const time_flag = NodeUtils.getChildByName(cell, 'time_limit');
            const time_bg = NodeUtils.getChildByName(cell, 'time_bg');
            time_flag.active = false;
            time_bg.active = false;
            //策划要求改隐藏
            // if (activeConfig || 2 > 1) {
            //     time_flag.active = true;
            //     time_bg.active = true;
            //     //时间限制


            // }
            // else {
            //     time_flag.active = false;
            //     time_bg.active = false;
            // }

            //按钮
            Button.removeDefaultListener(cell.children[0]);
            let lockID = unLockIDList[id - 1];
            if (lockID > 0) {
                LockFunctionUtils.listenUnLockState(MyServer.sdPlayer, cell.children[0], lockID, lockType.gray);
            }
            Button.addDefaultListener(cell.children[0], () => {
                let cb = () => {
                    this.openPageLayer(config);
                }
                LockFunctionUtils.isShowLockTips(lockID, cb);
            }, cc.Button.Transition.COLOR);
        };

        const ctrl = ScrollViewUtils.createCells(scrollRoot, prefab, getCellTypeID, updateCell, true, { rowColSize: 1, cellDx: 10, cellDy: 10 });
        ctrl.resetCapacity(chooseConfigs.length);

        //监听状态变化
        const lateUpdateList = () => {
            updateList();
            ctrl.resetCapacity(chooseConfigs.length);
            ctrl.updateAll();
        };

        IAsync.on(IAsync.getEventId(E_AsyncEvent.ActivityOpen), this, lateUpdateList);
        IAsync.on(IAsync.getEventId(E_AsyncEvent.ActivityClose), this, lateUpdateList);
        IAsync.on(IAsync.getEventId(E_AsyncEvent.FuctionOpen), this, lateUpdateList);
        IAsync.on(IAsync.getEventId(E_AsyncEvent.FuctionClose), this, lateUpdateList);
    }


    /**
     * 打开指定页面
     * @param type 
     */
    protected openPageLayer(config: CDLotteryList): void {
        Loader.loadRes('prefabs/lottery/lottery_page', cc.Prefab, (err: any, res: cc.Prefab) => {
            if (!res) {
                SuspendTip.add('找不到抽卡页面信息');
                return;
            }

            const canScroll = config.scroll === 1 && false;     //策划要求不可滚动

            let layer = new LotteryPage(config.showType, canScroll, NodeUtils.instantiate(res), this.prefabNode);
            layer.zIndex = 1;
            this.addChild(layer);

            IAsync.on(PlayerInfo.EVENT_ID, layer, (idx: number) => {
                if (idx === E_PlayerInfo.LEVEL) {
                    if (layer) {
                        layer.destroy();
                    }
                    layer = new LotteryPage(config.showType, canScroll, NodeUtils.instantiate(res), this.prefabNode);
                    layer.zIndex = 1;
                    this.addChild(layer);
                }
            });
        });


        // const layer = new PrayLayer(null, this.prefabNode);
        // this.addChild(layer);
    }
}