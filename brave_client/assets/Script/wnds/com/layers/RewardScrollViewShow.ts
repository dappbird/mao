import { ScrollViewCellCtrl, ScrollViewConfiguration, ScrollViewUtils } from "../../../api/nodes/utils/ScrollViewUtils";
import { ITimer } from "../../../api/timer/ITimer";
import { ApiUtils } from "../../../api/utils/ApiUtils";
import { MyServer } from "../../../data/MyServer";
import { SDDrop } from "../../../data/server/SDDrop";
import { E_GameClientConfig } from "../../../game/E_GameClientConfig";
import { ComItemNodeUtils } from "../../../utils/ComItemNodeUtils";

/**
 * 通用奖励滚动列表
 */
export abstract class RewardScrollViewShow {

    /**使用中的掉落 */
    private static dropUseList: SDDrop[] = null;
    /**使用中的掉落挂钩周期 */
    private static dropLifeList: cc.Node[] = null;


    /**
     * 初始化 嵌套时注意多个ctrl互相作用导致bug
     * @param dropId 
     * @param viewNode 
     * @param itemPrefab 
     * @param getComItem 
     * @param viewConfig 
     * @param cellCallback 
     */
    public static init(
        dropId: number | number[],
        viewNode: cc.Node,
        itemPrefab: cc.Node,
        getComItem: (cell: cc.Node) => cc.Node,
        viewConfig?: ScrollViewConfiguration,
        cellCallback?: (cellIn: cc.Node) => void
    ): ScrollViewCellCtrl {

        //设置默认参数
        if (!getComItem) {
            getComItem = this.defaultGetComItemNode;
        }

        const drop = SDDrop.create().addPossibleDrop(MyServer.sdPlayer, dropId);
        if (!this.dropLifeList) {
            this.dropLifeList = [];
            this.dropUseList = [];
            ITimer.frameLoop(E_GameClientConfig.FPS, this, this.checkLife);
        }
        this.dropUseList.push(drop);
        this.dropLifeList.push(viewNode);

        //生成列表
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

        const updateCell = (type: number, inIdx: number, cellIn: cc.Node) => {
            cellIn.x = 0;
            cellIn.y = 0;
            if (cellCallback) {
                cellCallback(cellIn);
            }
            ComItemNodeUtils.updateClientDrop(getComItem(cellIn), drop, inIdx);
        };

        //奖励分层渲染
        viewConfig = viewConfig || {};
        if (viewConfig.contentLayerBatch === undefined) {
            (viewConfig as any).contentLayerBatch = true;
        }

        const ctrl = ScrollViewUtils.createCells(viewNode, itemPrefab, getCellTypeID, updateCell, false, viewConfig);
        ctrl.resetCapacity(drop.getDropCount());

        return ctrl;
    }


    /**
     * 默认函数
     * @param cell 
     */
    private static defaultGetComItemNode(cell: cc.Node): cc.Node {
        return cell;
    }


    /**
     * 检测生命周期
     */
    private static checkLife(): void {
        const ls = this.dropLifeList;
        const us = this.dropUseList;
        for (let i = ls.length - 1; i >= 0; i--) {
            if (ApiUtils.isDestroyed(ls[i])) {
                us[i].destroy();
                us.splice(i, 1);
                ls.splice(i, 1);
            }
        }
    }
}