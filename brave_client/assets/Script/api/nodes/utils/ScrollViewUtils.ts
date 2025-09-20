import { E_TimeConfig } from "../../../data/defs/com/E_TimeConfig";
import { MathUtils } from "../../math/MathUtils";
import { HashMap } from "../../struct/HashMap";
import { ITimer } from "../../timer/ITimer";
import { ApiUtils } from "../../utils/ApiUtils";
import { LayeredBatchingRootRenderer } from "./assembler/LayeredBatchingRootRenderer";
import { NodeUtils } from "./NodeUtils";
import { TouchEventCtrl } from "./TouchEventCtrl";


/**默认使用分层渲染 */
export const DEFAULT_USE_LAYER_BATCH = false;

/**缓冲数组*/
const cellTypeIDBuf: number[] = [];


/**
 * 页面通用配置
 */
export interface CellViewConfiguration {
    /**动态替换，默认-false，传递数值则当数值 > 2倍显示数量时为true */
    readonly dynamicReplace?: boolean | number;
    /** 宽间距 默认10*/
    readonly cellDx?: number;
    /** 高间距 默认10*/
    readonly cellDy?: number;
    /** 无效ID 默认-1*/
    readonly invalidID?: number;
    /** 无效类型 默认-1*/
    readonly invalidType?: number;
    /** 左间距 默认-1-自适应*/
    readonly paddingLeft?: number;
    /** 右间距 默认-1-自适应*/
    readonly paddingRight?: number;
    /** 上间距 默认-1-自适应*/
    readonly paddingTop?: number;
    /** 下间距 默认-1-自适应*/
    readonly paddingDown?: number;
    /** 左间距 默认-0.5，半个间隔*/
    readonly paddingLeftRatio?: number;
    /** 右间距 默认-0.5，半个间隔*/
    readonly paddingRightRatio?: number;
    /** 上间距 默认-0.5，半个间隔*/
    readonly paddingTopRatio?: number;
    /** 下间距 默认-0.5，半个间隔*/
    readonly paddingDownRatio?: number;
    /**自动居中，默认-false */
    readonly autoInMiddle?: boolean;
    /**初始化时滚动到底部或者右部，默认-false */
    readonly initScrollToRightOrBottom?: boolean;
    /**内容分层渲染，默认-DEFAULT_USE_LAYER_BATCH */
    readonly contentLayerBatch?: boolean;
}


/**
 * ScrollView配置
 */
export interface ScrollViewConfiguration extends CellViewConfiguration {
    /** 单行 or 单列数量 默认-1-自适应*/
    readonly rowColSize?: number;
}


/**
 * ScrollView Cell 返回函数
 */
export interface ScrollViewCellCtrl {
    /** 更改数量 */
    readonly resetCapacity: (capacity: number) => void;
    /** 获取节点 */
    readonly getCell: (type: number, id: number) => cc.Node;
    /** 强制刷新所有节点 */
    readonly updateAll: () => void;
    /**释放控制器（默认跟着节点自动释放，这边提供手动） */
    readonly destroyCtrl: () => void;
    /**初始方向容量 */
    readonly startAxisSize: number;
}


/**
 * ScrollView Item 返回函数
 */
export interface ScrollViewItemCtrl {
    /** 更改数量 */
    readonly resetCapacity: (capacity: number) => void;
    /** 强制刷新所有节点 */
    readonly updateAll: () => void;
}



/**更新格子 */
export type TSV_UpdateCell = (type: number, id: number, cell: cc.Node, idx?: number) => void;
/**获取类型和id */
export type TSV_GetCellTID = (idx: number, typeID: number[]) => void;


/**滚动通用工具 */
export abstract class ScrollViewUtils {

    /**当前调用过的滚动列表 */
    private static scrollViewList: cc.ScrollView[] = null;

    /**
     * 初始化帧更新
     * @param sv 
     */
    private static addScrollViewUpdate(sv: cc.ScrollView): void {
        if (!this.scrollViewList) {
            this.scrollViewList = [];
        }
        if (-1 === this.scrollViewList.indexOf(sv)) {
            this.scrollViewList.push(sv);
            if (1 === this.scrollViewList.length) {
                ITimer.frameLoop(1, this, this.scrollViewUpdate);
            }
        }
    }


    /**
     * 初始化帧更新
     */
    private static scrollViewUpdate(): void {
        const list = this.scrollViewList;
        if (!list || 0 === list.length) {
            ITimer.clear(this, this.scrollViewUpdate);
            return;
        }

        const inTouching = TouchEventCtrl.inTouching;

        for (let i = list.length - 1; i >= 0; i--) {
            if (ApiUtils.isDestroyed(list[i])) {
                list.splice(i, 1);                                      //删除已释放
            }
            else if (!inTouching && list[i].node.activeInHierarchy) {
                (list[i] as any)._startBounceBackIfNeeded();            //回弹
            }
        }
    }


    /**
     * 创建
     * @param node 
     * @param cellPrefab 
     * @param getCellTypeID 
     * @param updateCell 
     * @param portrait 
     * @param config 
     * @returns 
     */
    public static createCells(
        node: cc.Node,
        cellPrefab: cc.Node,
        getCellTypeID: TSV_GetCellTID,
        updateCell: TSV_UpdateCell,
        portrait = true,
        config?: ScrollViewConfiguration
    ): ScrollViewCellCtrl {

        config = config || {};

        //预制体先隐藏
        NodeUtils.updateAlignment(cellPrefab);
        cellPrefab.active = false;
        const cellSize = cc.size(cellPrefab.width * cellPrefab.scaleX, cellPrefab.height * cellPrefab.scaleY);

        //滚动设置
        const scrollView = node.getComponentInChildren(cc.ScrollView);
        const scrollViewNode = scrollView.node;
        scrollView.vertical = portrait;
        scrollView.horizontal = !portrait;
        this.addScrollViewUpdate(scrollView);

        //滚动条设置
        const scrollBar = NodeUtils.getChildByName(scrollViewNode, 'scrollBar').getComponent(cc.Scrollbar);
        if (scrollBar) {
            if (portrait) {
                scrollBar.direction = cc.Scrollbar.Direction.VERTICAL;
                scrollView.horizontalScrollBar = null;
                scrollView.verticalScrollBar = scrollBar;
            }
            else {
                scrollBar.direction = cc.Scrollbar.Direction.HORIZONTAL;
                scrollView.horizontalScrollBar = scrollBar;
                scrollView.verticalScrollBar = null;
            }
        }

        //添加布局，计算单页可放数量（向上取整）
        let rowCount = 0;
        let colCount = 0;
        let layout: cc.Layout = null;

        const cellContent = NodeUtils.getChildByName(scrollViewNode, 'content');

        if (cellContent) {
            //不应该存在的
            {
                const w = cellContent.getComponent(cc.Widget);
                if (w) {
                    w.destroy();
                    console.error('scroll view cell content can not add component!');
                }
            }

            //清空一次
            cellContent.destroyAllChildren();

            const rowColSize = (config.rowColSize) || -1;
            const cellDx = (config.cellDx) ? config.cellDx : 0;
            const cellDy = (config.cellDy) ? config.cellDy : 0;
            const pl = ((config.paddingLeft || 0 === config.paddingLeft)) ? config.paddingLeft : -1;
            const pr = ((config.paddingRight || 0 === config.paddingRight)) ? config.paddingRight : -1;
            const pt = ((config.paddingTop || 0 === config.paddingTop)) ? config.paddingTop : -1;
            const pb = ((config.paddingDown || 0 === config.paddingDown)) ? config.paddingDown : -1;
            const plr = ((config.paddingLeftRatio || 0 === config.paddingLeftRatio)) ? config.paddingLeftRatio : 0.5;
            const prr = ((config.paddingRightRatio || 0 === config.paddingRightRatio)) ? config.paddingRightRatio : 0.5;
            const ptr = ((config.paddingTopRatio || 0 === config.paddingTopRatio)) ? config.paddingTopRatio : 0.5;
            const pbr = ((config.paddingDownRatio || 0 === config.paddingDownRatio)) ? config.paddingDownRatio : 0.5;

            NodeUtils.updateAlignment(scrollViewNode);

            const viewWidth = scrollViewNode.width;
            const viewHeight = scrollViewNode.height;

            //一个都放不下，提示异常
            if (viewWidth < cellSize.width || viewHeight < cellSize.height) {
                console.error('scroll view node size error: w = ' + viewWidth + ', h = ' + viewHeight);
            }
            if (cellSize.width <= 0 || cellSize.height <= 0) {
                console.error('scroll view cell size error: w = ' + cellSize.width + ', h = ' + cellSize.height);
            }

            const xi = MathUtils.getCellAutoCapacity(viewWidth, cellSize.width, undefined, portrait ? rowColSize : -1, cellDx, pl, pr, plr, prr);
            const yi = MathUtils.getCellAutoCapacity(viewHeight, cellSize.height, undefined, portrait ? -1 : rowColSize, cellDy, pt, pb, ptr, pbr);

            //计算数量
            colCount = xi.x;
            rowCount = yi.x;

            //设置间距
            layout = cellContent.getComponent(cc.Layout) || cellContent.addComponent(cc.Layout);
            layout.type = cc.Layout.Type.GRID;
            layout.resizeMode = cc.Layout.ResizeMode.CONTAINER;
            layout.startAxis = portrait ? cc.Layout.AxisDirection.HORIZONTAL : cc.Layout.AxisDirection.VERTICAL;
            layout.verticalDirection = cc.Layout.VerticalDirection.TOP_TO_BOTTOM;
            layout.horizontalDirection = cc.Layout.HorizontalDirection.LEFT_TO_RIGHT;
            layout.cellSize = cellSize;
            layout.spacingX = portrait ? xi.y : (cellDx >= 0 ? cellDx : xi.y);
            layout.spacingY = portrait ? (cellDy >= 0 ? cellDy : yi.y) : yi.y;

            layout.paddingLeft = Math.floor(pl >= 0 ? pl : (xi.y * plr));
            layout.paddingRight = Math.floor(pr >= 0 ? pr : (xi.y * prr));
            layout.paddingTop = Math.floor(pt >= 0 ? pt : (yi.y * ptr));
            layout.paddingBottom = Math.floor(pb >= 0 ? pb : (yi.y * pbr));

            //同时设置疑似容易导致layout递归错误，此处存疑
            if (portrait) {
                cellContent.width = viewWidth;
            }
            else {
                cellContent.height = viewHeight;
            }

            //分层渲染
            if ((DEFAULT_USE_LAYER_BATCH && config.contentLayerBatch !== false)
                || (!DEFAULT_USE_LAYER_BATCH && config.contentLayerBatch === true)) {
                LayeredBatchingRootRenderer.setInBatchMode(cellContent);
            }
        }

        //子元素
        const cellParent = new cc.Node();
        cellParent.active = false;
        scrollViewNode.addChild(cellParent);

        //无效配置读取
        const autoInMiddle = (config.autoInMiddle === true) || false;
        const invalidType = (config.invalidType) || -1;
        const invalidID = (config.invalidID) || -1;

        const showCapacity = portrait ? (colCount * (rowCount + 3)) : (rowCount * (colCount + 3));  // + 指定数量 是防止滚动过程中不可见
        let dynamicReplace = false;             //动态替换
        {
            if (typeof (config.dynamicReplace) === 'number') {
                dynamicReplace = showCapacity * 1.6 < config.dynamicReplace;
            }
            else {
                dynamicReplace = config.dynamicReplace === true;
            }
        }

        //动态更新用到的
        let cellTypes: number[] = null;         //映射类型
        let cellIDs: number[] = null;           //映射id
        let cellList: cc.Node[] = null;         //节点列表
        let cellUpdateIndexList: number[] = null;  //更新索引

        let showTypes: number[] = null;          //页面类型
        let showIDs: number[] = null;            //页面id
        let cellInUse: boolean[] = null;        //用于渲染中

        //非动态更新用到的
        let cellMap: HashMap<string, cc.Node> = null;   //元素映射表
        let cellUpdateIndexMap: HashMap<string, number> = null;   ///更新索引
        let cellShowKeyList: string[] = null;        //显示中的

        //初始化
        const createNewCell = () => {
            const cell = NodeUtils.instantiate(cellPrefab);
            cell.active = true;
            cell.x = cell.width * (cell.anchorX - 0.5);
            cell.y = cell.height * (cell.anchorY - 0.5);
            cellParent.addChild(cell);

            //失效掉自适应，不然容易造成多次缩进，外层已加一个空的固定大小的底层容器
            {
                const widget = cell.getComponent(cc.Widget);
                if (widget) {
                    if (widget.isAlignLeft && widget.left !== 0) {
                        widget.left = 0;
                    }
                    if (widget.isAlignRight && widget.right !== 0) {
                        widget.right = 0;
                    }
                    if (widget.isAlignTop && widget.top !== 0) {
                        widget.top = 0;
                    }
                    if (widget.isAlignBottom && widget.bottom !== 0) {
                        widget.bottom = 0;
                    }
                }
            }
            return cell;
        };

        if (dynamicReplace) {
            cellTypes = [];
            cellIDs = [];
            cellList = [];
            cellUpdateIndexList = [];

            showTypes = [];
            showIDs = [];
            cellInUse = [];

            for (let i = 0; i < showCapacity; i++) {
                cellTypes[i] = invalidType;
                cellIDs[i] = invalidID;
                cellList[i] = createNewCell();
                cellUpdateIndexList[i] = 0;
            }
        }
        else {
            cellMap = new HashMap<string, cc.Node>();
            cellUpdateIndexMap = new HashMap<string, number>();
        }

        const viewCellBgList: cc.Node[] = [];
        let currentCapacity = 0;      //当前数量
        let callLateUpdate = false;
        let ctrlDestroyed = false;

        /**更新总数量 */
        const resetCapacity = (capacity: number) => {
            if (currentCapacity === capacity || ctrlDestroyed) {
                return;
            }

            currentCapacity = capacity;
            callLateUpdate = true;

            //显示 + 创建 范围内的
            for (let i = 0; i < currentCapacity; i++) {
                if (viewCellBgList[i]) {
                    viewCellBgList[i].active = true;
                    continue;
                }
                const cellBg = viewCellBgList[i] = new cc.Node();
                cellBg.zIndex = i + 1;
                cellBg.width = cellSize.width;
                cellBg.height = cellSize.height;
                cellContent.addChild(cellBg);
            }

            //隐藏多余的
            for (let i = viewCellBgList.length - 1; i >= currentCapacity; i--) {
                viewCellBgList[i].active = false;
            }

            updateView();
        };

        //根据id获取指定节点
        const getCell = (type: number, id: number) => {
            if (dynamicReplace) {
                let fromIdx = 0;
                while (fromIdx < cellIDs.length) {
                    const idx = cellIDs.indexOf(id, fromIdx);
                    if (idx === -1) {
                        return null;
                    }
                    if (cellTypes[idx] === type && cellInUse[idx]) {
                        return cellList[idx];
                    }
                    fromIdx = idx + 1;
                }
            }
            else {
                const cellKey = type + '._.' + id;
                const cell = cellMap.get(cellKey);
                if (cell) {
                    if (cell.parent === cellParent) {
                        cellUpdateIndexMap.put(cellKey, -1);        //待到要显示的时候刷新
                    }
                    else {
                        return cell;
                    }
                }
            }

            return null;
        };

        const showV2 = cc.v2(); //显示位置缓存
        let updateAllIndex = 1;

        //更新全部
        const updateAll = () => {
            updateAllIndex++;
        };

        //更新页
        const updateView = () => {
            if (ctrlDestroyed) {
                return;
            }

            //计算坐标
            {
                showV2.x = -scrollViewNode.width / 2;
                showV2.y = scrollViewNode.height / 2;
                scrollViewNode.convertToWorldSpaceAR(showV2, showV2);
                cellContent.convertToNodeSpaceAR(showV2, showV2);
            }

            //根据坐标计算第一个显示的索引
            let startIdx = -1;
            {
                if (portrait) {
                    const dy = showV2.y;
                    for (let i = 0; i < currentCapacity; i += colCount) {
                        if (viewCellBgList[i].y <= dy) {
                            startIdx = i - colCount;
                            break;
                        }
                    }
                }
                else {
                    const dx = showV2.x;
                    for (let i = 0; i < currentCapacity; i += rowCount) {
                        if (viewCellBgList[i].x >= dx) {
                            startIdx = i - rowCount;
                            break;
                        }
                    }
                }
                startIdx = MathUtils.clamp(startIdx, 0, currentCapacity - 1);
                if (startIdx < 0) {
                    return;
                }
            }

            if (dynamicReplace) {
                //重置
                for (let i = 0; i < showCapacity; i++) {
                    const bgIdx = i + startIdx;
                    getCellTypeID(bgIdx, cellTypeIDBuf);
                    showTypes[i] = cellTypeIDBuf[0];
                    showIDs[i] = cellTypeIDBuf[1];
                    cellInUse[i] = false;
                }

                for (let i = 0; i < showCapacity; i++) {
                    //获取类型和id
                    const bgIdx = i + startIdx;
                    if (bgIdx >= currentCapacity) {
                        break;
                    }
                    const utype = showTypes[i];
                    const uid = showIDs[i];
                    let cellIdx = -1;

                    //查找已存在
                    {
                        let fromIdx = 0;
                        while (fromIdx < showCapacity) {
                            const idIdx = cellIDs.indexOf(uid, fromIdx);
                            if (idIdx === -1) {
                                break;
                            }
                            if (cellTypes[idIdx] === utype) {
                                cellIdx = idIdx;
                                break;
                            }
                            fromIdx = idIdx + 1;
                        }
                    }

                    if (cellIdx < 0) {
                        //找一个明确不需要用的
                        for (let j = 0; j < showCapacity; j++) {
                            if (cellInUse[j]) {
                                continue;
                            }

                            let canUse = true;

                            do {
                                if (cellIDs[j] === invalidID) {
                                    break;
                                }
                                const idIdx = showIDs.indexOf(cellIDs[j]);
                                if (-1 === idIdx) {
                                    break;
                                }
                                const typeIdx = showTypes.indexOf(cellTypes[j]);
                                if (-1 === typeIdx) {
                                    break;
                                }
                                canUse = false;
                            } while (false);

                            if (canUse) {
                                cellIdx = j;
                                break;
                            }
                        }

                        //没有，则没有使用的就可以
                        if (cellIdx < 0) {
                            for (let j = 0; j < showCapacity; j++) {
                                if (!cellInUse[j]) {
                                    cellIdx = j;
                                    break;
                                }
                            }
                        }

                        //刷新
                        cellTypes[cellIdx] = utype;
                        cellIDs[cellIdx] = uid;
                        cellUpdateIndexList[cellIdx] = updateAllIndex - 1; //使更新
                    }

                    cellInUse[cellIdx] = true;

                    //显示
                    const bg = viewCellBgList[bgIdx];
                    const cell = cellList[cellIdx];
                    if (cell.parent !== bg) {
                        cell.removeFromParent(false);
                        bg.addChild(cell);
                    }

                    //更新
                    if (cellUpdateIndexList[cellIdx] !== updateAllIndex) {
                        if (uid !== invalidID) {
                            updateCell(utype, uid, cellList[cellIdx], bgIdx);
                        }
                        cellUpdateIndexList[cellIdx] = updateAllIndex;
                    }
                }

                //不用显示的要隐藏
                for (let i = 0; i < showCapacity; i++) {
                    if (!cellInUse[i]) {
                        cellList[i].removeFromParent(false);
                        cellParent.addChild(cellList[i]);
                    }
                }
            }
            else {
                const newKeyList = [];
                for (let i = 0; i < showCapacity; i++) {
                    const bgIdx = i + startIdx;
                    if (bgIdx >= currentCapacity) {
                        break;
                    }
                    getCellTypeID(bgIdx, cellTypeIDBuf);

                    const utype = cellTypeIDBuf[0];
                    const uid = cellTypeIDBuf[1];
                    if (utype === invalidType || uid === invalidID) {
                        continue;
                    }

                    const cellKey = utype + '._.' + uid;
                    if (newKeyList.indexOf(cellKey) >= 0) {
                        console.error('scroll view item key repeat！key = ' + cellKey);
                    }
                    else {
                        newKeyList.push(cellKey);
                    }

                    let cell = cellMap.get(cellKey);
                    if (!cell) {
                        cell = createNewCell();
                        cellMap.put(cellKey, cell);
                        cellUpdateIndexMap.put(cellKey, -1);
                    }

                    //添加到显示
                    cell.active = true;
                    const bg = viewCellBgList[bgIdx];
                    if (cell.parent !== bg) {
                        cell.removeFromParent(false);
                        bg.addChild(cell);
                    }

                    if (cellUpdateIndexMap.get(cellKey) !== updateAllIndex) {
                        updateCell(utype, uid, cell, bgIdx);
                        cellUpdateIndexMap.put(cellKey, updateAllIndex);
                    }
                }

                //不用显示的要隐藏
                if (cellShowKeyList) {
                    for (let i = cellShowKeyList.length - 1; i >= 0; i--) {
                        const cellKey = cellShowKeyList[i];
                        if (-1 === newKeyList.indexOf(cellKey)) {
                            const cell = cellMap.get(cellKey);
                            if (cell) {
                                cell.removeFromParent(false);
                                cellParent.addChild(cell);
                                cell.active = false;
                            }
                        }
                    }
                }
                cellShowKeyList = newKeyList;
            }

            //自动居中
            if (autoInMiddle) {
                let dxy = 0;
                if (portrait) {
                    if (cellContent.height < scrollViewNode.height) {
                        dxy = (scrollViewNode.height - cellContent.height) / 2;
                    }
                    if (dynamicReplace) {
                        for (let i = 0, len = cellInUse.length; i < len; i++) {
                            if (cellInUse[i]) {
                                cellList[i].y = dxy;
                            }
                        }
                    }
                    else {
                        for (let i = cellShowKeyList.length - 1; i >= 0; i--) {
                            const cell = cellMap.get(cellShowKeyList[i]);
                            if (cell) {
                                cell.y = dxy;
                            }
                        }
                    }
                }
                else {
                    if (cellContent.width < scrollViewNode.width) {
                        dxy = (scrollViewNode.width - cellContent.width) / 2;
                    }
                    if (dynamicReplace) {
                        for (let i = 0, len = cellInUse.length; i < len; i++) {
                            if (cellInUse[i]) {
                                cellList[i].x = dxy;
                            }
                        }
                    }
                    else {
                        for (let i = cellShowKeyList.length - 1; i >= 0; i--) {
                            const cell = cellMap.get(cellShowKeyList[i]);
                            if (cell) {
                                cell.x = dxy;
                            }
                        }
                    }
                }
            }
        };

        //帧更新
        ITimer.frameLoop(1, cellParent, () => {
            if (!scrollViewNode.activeInHierarchy) {
                return;
            }
            //调用过清空的，默认停止当前ctrl
            if (viewCellBgList.length > 0 && ApiUtils.isDestroyed(viewCellBgList[0])) {
                if (!ctrlDestroyed) {
                    destroyCtrl();
                }
                return;
            }
            if (callLateUpdate) {
                ITimer.callLater(cellParent, updateView);
                callLateUpdate = false;
            }
            else {
                updateView();
            }
        });

        //首次要滚动到头部
        ITimer.callLater(cellParent, () => {
            if (ctrlDestroyed) {
                return;
            }

            NodeUtils.updateAlignment(cellContent.parent);
            if (scrollBar.node.activeInHierarchy) {
                NodeUtils.updateAlignment(scrollBar.node);
            }

            if (portrait) {
                if (config.initScrollToRightOrBottom) {
                    scrollView.scrollToBottom(0);
                }
                else {
                    scrollView.scrollToTop(0);
                }
            }
            else {
                if (config.initScrollToRightOrBottom) {
                    scrollView.scrollToRight(0);
                }
                else {
                    scrollView.scrollToLeft(0);
                }
            }
            updateView();
        });

        const destroyCtrl = () => {
            ctrlDestroyed = true;
            cellParent.destroy();
        };

        //页面重用，释放上次控制器
        {
            if ((scrollView as any).destroyCtrl) {
                (scrollView as any).destroyCtrl();
            }
            (scrollView as any).destroyCtrl = destroyCtrl;
        }

        //返回获取对应cell的函数
        return {
            resetCapacity: resetCapacity,
            getCell: getCell,
            updateAll: updateAll,
            destroyCtrl: destroyCtrl,
            startAxisSize: portrait ? colCount : rowCount
        };
    }


    /**
     * 创建（大小不一致的）
     * @param node 
     * @param getItemSize 
     * @param showItem 
     * @param portrait 纵向滚动
     * @param config 单行 or 单列数量 默认-1-自适应
     */
    public static createItems(
        node: cc.Node,
        getItemSize: (idx: number, size: cc.Size) => void,
        showItem: (idx: number, parent: cc.Node) => void,
        portrait = true,
        config?: ScrollViewConfiguration
    ): ScrollViewItemCtrl {

        config = config || {};

        //滚动设置
        const scrollView = node.getComponentInChildren(cc.ScrollView);
        const scrollViewNode = scrollView.node;
        scrollView.vertical = portrait;
        scrollView.horizontal = !portrait;
        this.addScrollViewUpdate(scrollView);

        //滚动条设置
        const scrollBar = NodeUtils.getChildByName(scrollViewNode, 'scrollBar').getComponent(cc.Scrollbar);
        scrollBar.direction = portrait ? cc.Scrollbar.Direction.VERTICAL : cc.Scrollbar.Direction.HORIZONTAL;

        let viewWidth = 0;
        let viewHeight = 0;

        //设置间距
        const itemContent = NodeUtils.getChildByName(scrollViewNode, 'content');
        if (itemContent) {
            const layout = itemContent.getComponent(cc.Layout) || itemContent.addComponent(cc.Layout);
            layout.type = portrait ? cc.Layout.Type.VERTICAL : cc.Layout.Type.HORIZONTAL;
            layout.resizeMode = cc.Layout.ResizeMode.CONTAINER;
            layout.verticalDirection = cc.Layout.VerticalDirection.TOP_TO_BOTTOM;
            layout.horizontalDirection = cc.Layout.HorizontalDirection.LEFT_TO_RIGHT;
            if (portrait) {
                const pt = ((config.paddingTop || 0 === config.paddingTop)) ? config.paddingTop : -1;
                const pb = ((config.paddingDown || 0 === config.paddingDown)) ? config.paddingDown : -1;
                layout.spacingY = (config.cellDy) ? config.cellDy : 0;
                layout.paddingTop = Math.floor(pt >= 0 ? pt : (portrait ? 0 : 8));
                layout.paddingBottom = Math.floor(pb >= 0 ? pb : (portrait ? 0 : 8));
            }
            else {
                const pl = ((config.paddingLeft || 0 === config.paddingLeft)) ? config.paddingLeft : -1;
                const pr = ((config.paddingRight || 0 === config.paddingRight)) ? config.paddingRight : -1;
                layout.spacingX = (config.cellDx) ? config.cellDx : 0;
                layout.paddingLeft = Math.floor(pl >= 0 ? pl : (portrait ? 8 : 0));
                layout.paddingRight = Math.floor(pr >= 0 ? pr : (portrait ? 8 : 0));
            }

            NodeUtils.updateAlignment(scrollViewNode);

            viewWidth = scrollViewNode.width;
            viewHeight = scrollViewNode.height;

            if (portrait) {
                itemContent.width = viewWidth;
            }
            else {
                itemContent.height = viewHeight;
            }
        }

        //子元素
        const viewItemBgList: cc.Node[] = [];

        //更新总数量
        const itemSize = cc.size(0);
        let currentCapacity = 0;      //当前数量
        let callLateUpdate = false;
        const resetCapacity = (capacity: number) => {
            currentCapacity = capacity;
            callLateUpdate = true;
            //显示 + 创建 范围内的
            for (let i = 0; i < capacity; i++) {
                let itemBg = viewItemBgList[i];
                if (itemBg) {
                    itemBg.active = true;
                }
                else {
                    itemBg = viewItemBgList[i] = new cc.Node();
                    itemBg.zIndex = i + 1;
                    itemContent.addChild(itemBg);
                }
                getItemSize(i, itemSize);
                if (portrait) {
                    itemBg.height = itemSize.height;
                    itemBg.width = viewWidth;
                }
                else {
                    itemBg.width = itemSize.width;
                    itemBg.height = viewHeight;
                }
            }

            //隐藏多余的
            for (let i = viewItemBgList.length - 1; i >= capacity; i--) {
                viewItemBgList[i].active = false;
            }

            updateView();
        };

        //更新全部
        const updateAll = () => {
            // resetCapacity(currentCapacity);
        };

        //开始添加元素
        const showPos = cc.v2();
        const updateView = () => {
            //计算坐标
            showPos.x = -scrollViewNode.width / 2;
            showPos.y = scrollViewNode.height / 2;
            scrollViewNode.convertToWorldSpaceAR(showPos, showPos);
            itemContent.convertToNodeSpaceAR(showPos, showPos);

            //根据坐标计算第一个显示的索引
            let startIdx = -1;
            let endIdx = currentCapacity - 1;
            if (portrait) {
                const startY = showPos.y;
                for (let i = 0; i < currentCapacity; i++) {
                    if (viewItemBgList[i].y <= startY) {
                        startIdx = i - 1;
                        break;
                    }
                }
                startIdx = MathUtils.clamp(startIdx, 0, currentCapacity - 1);

                const endY = startY - viewHeight;
                if (currentCapacity > 0) {
                    for (let i = startIdx; i < currentCapacity; i++) {
                        if (viewItemBgList[i].y <= endY) {
                            endIdx = i + 1;
                            break;
                        }
                    }
                }
            }
            else {
                const startX = showPos.x;
                for (let i = 0; i < currentCapacity; i++) {
                    if (viewItemBgList[i].x >= startX) {
                        startIdx = i - 1;
                        break;
                    }
                }
                startIdx = MathUtils.clamp(startIdx, 0, currentCapacity - 1);

                const endX = startX + viewWidth;
                if (currentCapacity > 0) {
                    for (let i = 0; i < currentCapacity; i++) {
                        if (viewItemBgList[i].x >= endX) {
                            endIdx = i + 1;
                            break;
                        }
                    }
                }
            }

            endIdx = MathUtils.clamp(endIdx, 0, currentCapacity - 1);

            if (startIdx >= 0 && endIdx >= startIdx) {
                for (let i = startIdx; i <= endIdx; i++) {
                    showItem(i, viewItemBgList[i]);
                    const ch = viewItemBgList[i].children[0];
                    if (ch) {
                        ch.active = true;
                    }
                }
            }

            //不用显示的要隐藏
            for (let i = 0; i < startIdx; i++) {
                const ch = viewItemBgList[i].children[0];
                if (ch) {
                    ch.active = false;
                }
            }
            for (let i = endIdx + 1; i < currentCapacity; i++) {
                const ch = viewItemBgList[i].children[0];
                if (ch) {
                    ch.active = false;
                }
            }
        };

        //帧更新
        ITimer.frameLoop(1, scrollViewNode, () => {
            if (!scrollViewNode.activeInHierarchy) {
                return;
            }
            if (callLateUpdate) {
                ITimer.callLater(this, updateView);
                callLateUpdate = false;
            }
            else {
                updateView();
            }
        });

        //首次要滚动到头部
        ITimer.callLater(scrollViewNode, () => {
            NodeUtils.updateAlignment(itemContent.parent);
            if (scrollBar.node.activeInHierarchy) {
                NodeUtils.updateAlignment(scrollBar.node);
            }
            if (portrait) {
                scrollView.scrollToTop(0);
            }
            else {
                scrollView.scrollToLeft(0);
            }
            updateView();
        });

        return {
            resetCapacity: resetCapacity,
            updateAll: updateAll
        };
    }


    /**
     * 滚动指定序号的元素到可视范围内
     * @param sv 
     * @param index 
     * @param speed 1s滚动多少像素
     * @param maxTime 当配置的是速度时，最大滚动时间
     */
    public static scrollItemInVisible(sv: cc.Node | cc.ScrollView, index: number, speed = 888, maxTime = 0): void {
        if (!(sv instanceof cc.ScrollView)) {
            sv = sv.getComponentInChildren(cc.ScrollView);
        }
        if (!sv) {
            return;
        }

        const cellContent = NodeUtils.getChildByName(sv.node, 'content');
        if (!cellContent) {
            return;
        }

        const svWidth = cellContent.parent.width;
        const svHeight = cellContent.parent.height;

        const contentWidth = cellContent.width;
        const contentHeight = cellContent.height;

        //显示不满
        if ((svWidth >= contentWidth && svHeight >= contentHeight)
            || (!sv.horizontal && svHeight >= contentHeight)
            || (!sv.vertical && svWidth >= contentWidth)) {
            return;
        }

        const chs = cellContent.children;
        index = MathUtils.clamp(index, 0, chs.length - 1);
        if (index < 0) {
            return;
        }

        const item = chs[index];
        const offset = sv.getScrollOffset();
        let newx = offset.x;
        let newy = offset.y;

        if (sv.horizontal) {
            const leftv = -offset.x;
            const rightv = leftv + svWidth;
            const size = item.width;
            const maxx = item.x + size * 0.5;
            const minx = item.x - size * 0.5;

            if (maxx > rightv || minx < leftv) {
                if (size >= svWidth) {   //一个都显示不下
                    newx = -(item.x - svWidth / 2);
                }
                else {
                    if (maxx > rightv) {
                        newx = -(maxx - svWidth) - 1;
                    }
                    else {
                        newx = -minx + 1;
                    }
                }
            }
        }

        if (sv.vertical) {
            const topv = -offset.y;
            const bottomv = topv - svHeight;
            const size = item.height;
            const maxy = item.y + size * 0.5;
            const miny = item.y - size * 0.5;

            if (maxy > topv || miny < bottomv) {
                if (size >= svHeight) {   //一个都显示不下
                    newy = -item.y - svHeight / 2;
                }
                else {
                    if (maxy > topv) {
                        newy = -maxy - 1;
                    }
                    else {
                        newy = -(miny + svHeight) + 1;
                    }
                }
            }
        }

        //开始滚动
        const s = Math.max(Math.abs(offset.x - newx), Math.abs(offset.y - newy));
        if (s > 0.001) {
            offset.x = newx;
            offset.y = newy;
            if (speed > 0) {
                let t = s / speed;
                if (maxTime > 0) {
                    t = Math.min(t, maxTime / E_TimeConfig.Second);
                }
                sv.scrollToOffset(offset, t);
            }
            else {
                sv.scrollToOffset(offset, -speed / E_TimeConfig.Second);
            }
        }
    }
}