import { MathUtils } from "../../math/MathUtils";
import { ITimer } from "../../timer/ITimer";
import { Button } from "../button/Button";
import { MyNode } from "../MyNode";
import { LayeredBatchingRootRenderer } from "./assembler/LayeredBatchingRootRenderer";
import { NodeUtils } from "./NodeUtils";
import { CellViewConfiguration, DEFAULT_USE_LAYER_BATCH } from "./ScrollViewUtils";

/**缓冲数组*/
const cellTypeIDBuf = [];


/**
 * PageView配置
 */
export interface PageViewConfiguration extends CellViewConfiguration {
    /** 一页行数*/
    readonly pageRowCount?: number;
    /** 一页列数*/
    readonly pageColCount?: number;
}


/**
 * PageView 返回函数
 */
export interface PageViewCtrl {
    /** 更改数量 */
    readonly resetCapacity: (capacity: number) => void;
    /** 获取节点 */
    readonly getCell: (type: number, id: number) => cc.Node;
    /** 强制刷新所有节点 */
    readonly updateAll: () => void;
    /**立即渲染 */
    readonly updatePageCell: () => void;
    /**每页容量 */
    readonly pageCapacity: number;
    /**翻页组件 */
    readonly pageView: cc.PageView;
}


/**翻页通用工具 */
export abstract class PageViewUtils {

    /**
     * 通用创建
     * @param node 
     * @param cellPrefab 
     * @param getCellTypeID 
     * @param updateCell 
     * @param config 
     * @returns 
     */
    public static createCells(
        node: cc.Node,
        cellPrefab: cc.Node,
        getCellTypeID: (idx: number, typeID: number[]) => void,
        updateCell: (type: number, id: number, cell: cc.Node, dataIndex: number) => void,
        config?: PageViewConfiguration
    ): PageViewCtrl {

        config = config || {};

        NodeUtils.updateAlignment(cellPrefab);
        cellPrefab.active = false;

        const cellSize = cc.size(cellPrefab.width, cellPrefab.height);
        const pageView = node.getComponentInChildren(cc.PageView);
        const pageViewNode = pageView.node;

        NodeUtils.updateAlignment(pageViewNode);

        const pageWidth = pageViewNode.width;
        const pageHeight = pageViewNode.height;

        // const indicator = pageViewNode.getChildByName('indicator');
        // if (indicator && indicator.active) {
        //     pageHeight = node.y + pageHeight * (1 - node.anchorY) - (indicator.y + indicator.height * (1 - indicator.anchorY));
        // }

        let rowCount = 0;
        let colCount = 0;
        let addLayout: (bode: cc.Node) => void = null;
        const cellContent = NodeUtils.getChildByName(pageViewNode, 'content');
        if (cellContent) {
            const pageRowCount = (config.pageRowCount) || -1;
            const pageColCount = (config.pageColCount) || -1;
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

            const xi = MathUtils.getCellAutoCapacity(pageWidth, cellSize.width, undefined, pageColCount, cellDx, pl, pr, plr, prr);
            const yi = MathUtils.getCellAutoCapacity(pageHeight, cellSize.height, undefined, pageRowCount, cellDy, pt, pb, ptr, pbr);

            //计算数量
            colCount = xi.x;
            rowCount = yi.x;

            //设置间距
            addLayout = (layoutNode: cc.Node) => {
                const layout = layoutNode.getComponent(cc.Layout) || layoutNode.addComponent(cc.Layout);
                layout.type = cc.Layout.Type.GRID;
                layout.resizeMode = cc.Layout.ResizeMode.NONE;
                layout.startAxis = cc.Layout.AxisDirection.HORIZONTAL;
                layout.verticalDirection = cc.Layout.VerticalDirection.TOP_TO_BOTTOM;
                layout.horizontalDirection = cc.Layout.HorizontalDirection.LEFT_TO_RIGHT;
                layout.cellSize = cellSize;
                layout.spacingX = xi.y;
                layout.spacingY = yi.y;

                layout.paddingLeft = Math.floor(pl >= 0 ? pl : (xi.y * plr));
                layout.paddingRight = Math.floor(pr >= 0 ? pr : (xi.y * prr));
                layout.paddingTop = Math.floor(pt >= 0 ? pt : (yi.y * ptr));
                layout.paddingBottom = Math.floor(pb >= 0 ? pb : (yi.y * pbr));
            };

            //分层渲染
            if ((DEFAULT_USE_LAYER_BATCH && config.contentLayerBatch !== false)
                || (!DEFAULT_USE_LAYER_BATCH && config.contentLayerBatch === true)) {
                LayeredBatchingRootRenderer.setInBatchMode(cellContent);
            }
        }

        const pageCapacity = rowCount * colCount;

        //子元素
        const cellParent = new cc.Node();
        cellParent.active = false;
        pageViewNode.addChild(cellParent);

        const invalidType = (config.invalidType) || -1;
        const invalidID = (config.invalidID) || -1;

        const cellInUse: boolean[] = [];        //用于渲染中
        const cellList: cc.Node[] = [];         //节点列表
        const cellUpdateIndexs: number[] = [];  //更新索引

        const cellTypes: number[] = [];          //映射类型
        const cellIDs: number[] = [];            //映射id
        const showTypes: number[] = [];          //页面类型
        const showIDs: number[] = [];            //页面id

        //初始化两页
        for (let i = pageCapacity + pageCapacity - 1; i >= 0; i--) {
            const cell = cellList[i] = NodeUtils.instantiate(cellPrefab);
            cell.active = true;
            cellParent.addChild(cell);

            cellTypes[i] = invalidType;
            cellIDs[i] = invalidID;
            cellUpdateIndexs[i] = 0;
        }

        let currentCapacity = 0;      //当前数量
        let callLateUpdate = false;

        //更新总数量
        const pageNodeList: cc.Node[] = [];
        const resetCapacity = (newCapacity: number) => {
            if (currentCapacity === newCapacity) {
                return;
            }

            currentCapacity = newCapacity;
            callLateUpdate = true;

            const pageCount = Math.floor(currentCapacity / pageCapacity) + ((currentCapacity % pageCapacity === 0 ? 0 : 1));

            for (let i = 0; i < pageCount; i++) {
                if (pageNodeList[i]) {
                    pageNodeList[i].active = true;
                    continue;
                }

                const newPage = pageNodeList[i] = new MyNode();
                newPage.width = pageWidth;
                newPage.height = pageHeight;
                addLayout(newPage);
                pageView.addPage(newPage);

                // //分层渲染
                // if (config.contentLayerBatch === true) {
                //     LayeredBatchingRootRenderer.setInBatchMode(newPage);
                // }
            }
            for (let i = pageNodeList.length - 1; i >= pageCount; i--) {
                pageView.removePageAtIndex(i);
                pageNodeList[i].destroy();
            }
            pageNodeList.length = pageCount;

            updatePageCell();
        };

        //根据id获取指定节点
        const getCell = (type: number, id: number) => {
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
            return null;
        };

        //更新全部
        let updateAllIndex = 1;
        const updateAll = () => {
            updateAllIndex++;
        };

        /**更新一页 */
        const updatePage = (pageIdx: number, offset: number) => {
            if (pageIdx < 0) {
                return;
            }

            let pageMaxIndex = Math.floor(currentCapacity / pageCapacity);
            if (currentCapacity > 0 && (currentCapacity % pageCapacity) === 0) {
                pageMaxIndex--;
            }
            if (pageIdx > pageMaxIndex) {
                return;
            }

            const page = pageNodeList[pageIdx];
            const pageOffsetIndex = pageIdx * pageCapacity;

            for (let i = 0; i < pageCapacity; i++) {
                const utype = showTypes[i + offset];
                const uid = showIDs[i + offset];
                if (invalidType === utype) {    //|| invalidID === uid，第一件装备被分解可能就是-1，尴尬
                    break;
                }

                let typeIDIdx = -1;

                //查找已存在
                let fromIdx = 0;
                while (fromIdx < cellIDs.length) {
                    const idx = cellIDs.indexOf(uid, fromIdx);
                    if (idx === -1) {
                        break;
                    }
                    if (cellTypes[idx] === utype) {
                        typeIDIdx = idx;
                        break;
                    }
                    fromIdx = idx + 1;
                }

                //不存在，找一个不使用的替换
                if (typeIDIdx < 0) {
                    for (let j = cellInUse.length - 1; j >= 0; j--) {
                        if (cellInUse[j]) {
                            continue;
                        }

                        let canUse = true;
                        do {
                            if (cellIDs[j] === invalidID) {
                                break;
                            }
                            const idx = showIDs.indexOf(cellIDs[j]);
                            if (-1 === idx) {
                                break;
                            }
                            const idx2 = showTypes.indexOf(cellTypes[j]);
                            if (-1 === idx2) {
                                break;
                            }
                            canUse = false;
                        } while (false);

                        if (canUse) {
                            typeIDIdx = j;
                            break;
                        }
                    }

                    //没有明确不需要用的
                    if (typeIDIdx < 0) {
                        for (let j = cellInUse.length - 1; j >= 0; j--) {
                            if (!cellInUse[j]) {
                                typeIDIdx = j;
                                break;
                            }
                        }
                    }

                    //刷新
                    cellTypes[typeIDIdx] = utype;
                    cellIDs[typeIDIdx] = uid;
                    cellUpdateIndexs[typeIDIdx] = updateAllIndex - 1; //使更新
                }

                //更新步骤不一致
                if (cellUpdateIndexs[typeIDIdx] !== updateAllIndex) {
                    updateCell(utype, uid, cellList[typeIDIdx], pageOffsetIndex + i);
                    cellUpdateIndexs[typeIDIdx] = updateAllIndex;
                }

                //重新排序和显示
                cellInUse[typeIDIdx] = true;
                const cell = cellList[typeIDIdx];
                if (cell.parent !== page) {
                    cell.removeFromParent(false);
                    if (cc.isValid(cell)) {
                        page.addChild(cell);
                    }

                }
                if (cell.zIndex !== i) {
                    cell.zIndex = i;
                }
            }
        }

        //更新页
        const updatePageCell = () => {

            //标志重置
            for (let i = cellList.length - 1; i >= 0; i--) {
                cellInUse[i] = false;
                showTypes[i] = invalidType;
                showIDs[i] = invalidID;
            }

            //最多可见两页
            const dx = pageView.getScrollOffset().x;
            let idx1 = -1;
            let idx2 = -1;

            if (dx >= 0) {
                idx1 = 0;
            }
            else {
                const pw = Math.floor(pageWidth);
                const pdx = Math.floor(-dx);
                const r = pdx % pw;

                const igorn = 16;
                if (r <= igorn || r >= pw - igorn) {
                    idx1 = Math.floor(pdx / pw);
                    if (r > igorn) {
                        idx1 += 1;
                    }
                }
                else {
                    idx1 = Math.floor(pdx / pw);
                    idx2 = idx1 + 1;
                }
            }

            //记录uid
            if (idx1 >= 0) {
                const offset = idx1 * pageCapacity;
                for (let i = 0; i < pageCapacity; i++) {
                    getCellTypeID(i + offset, cellTypeIDBuf);
                    showTypes[i] = cellTypeIDBuf[0];
                    showIDs[i] = cellTypeIDBuf[1];
                }
            }
            if (idx2 >= 0) {
                const offset = idx2 * pageCapacity;
                for (let i = 0; i < pageCapacity; i++) {
                    getCellTypeID(i + offset, cellTypeIDBuf);
                    showTypes[i + pageCapacity] = cellTypeIDBuf[0];
                    showIDs[i + pageCapacity] = cellTypeIDBuf[1];
                }
            }

            //更新显示
            updatePage(idx1, 0);
            updatePage(idx2, pageCapacity);

            //不用显示的要隐藏
            for (let i = cellInUse.length - 1; i >= 0; i--) {
                if (!cellInUse[i]) {
                    cellList[i].removeFromParent(false);
                    if (cellList[i] && cc.isValid(cellList[i])) {
                        cellParent.addChild(cellList[i]);
                    }
                }
            }

            callLateUpdate = false;
        };

        //帧更新
        ITimer.frameLoop(1, pageViewNode, () => {
            if (!pageViewNode.activeInHierarchy) {
                return;
            }
            if (callLateUpdate) {
                ITimer.callLater(this, updatePageCell);
            }
            else {
                updatePageCell();
            }
        });

        //返回获取对应cell的函数
        return {
            resetCapacity: resetCapacity,
            getCell: getCell,
            updateAll: updateAll,
            updatePageCell: updatePageCell,
            pageCapacity: pageCapacity,
            pageView: pageView
        };
    }


    /**
     * 添加翻页控制
     * @param node 
     * @param prev 
     * @param next 
     * @param time 
     * @param distance
     * @param autoHide 
     * @param vertical
     * @returns 
     */
    public static setCtrl(node: cc.Node, prev: cc.Node, next: cc.Node, time = 1, distance = -1, autoHide = true, vertical = false): void {
        const pageView = node.getComponentInChildren(cc.PageView);
        if (!pageView) {
            return;
        }

        if (prev) {
            Button.addDefaultListener(prev, () => {
                const idx = pageView.getCurrentPageIndex() - 1;
                if (idx >= 0) {
                    pageView.scrollToPage(idx, time);
                }
            });
        }

        if (next) {
            Button.addDefaultListener(next, () => {
                const idx = pageView.getCurrentPageIndex() + 1;
                if (idx < pageView.getPages().length) {
                    pageView.scrollToPage(idx, time);
                }
            });
        }

        if (!autoHide) {
            return;
        }

        //计算有效滚动距离
        const length = vertical ? pageView.node.height : pageView.node.width;
        if (distance <= 0) {
            distance = length * pageView.scrollThreshold;
        }
        const opacityDistance = length - distance;

        //帧更新透明度
        ITimer.frameLoop(1, node, () => {
            if (!node.activeInHierarchy) {
                return;
            }

            if (pageView.getPages().length <= 1) {
                prev.active = next.active = false;
                return;
            }

            const offset = pageView.getScrollOffset();
            const maxOffset = pageView.getMaxScrollOffset();

            if (vertical) {
                console.error('TODO: vertical page view ctrl.');
            }
            else {
                let dx = offset.x + distance;
                if (dx > 0) {
                    prev.active = false;
                }
                else {
                    prev.active = true;
                    if (dx < -opacityDistance) {
                        prev.opacity = 255;
                    }
                    else {
                        prev.opacity = 255 * -dx / opacityDistance;
                    }
                }

                dx = offset.x + maxOffset.x - distance;
                if (dx < 0) {
                    next.active = false;
                }
                else {
                    next.active = true;
                    if (dx > opacityDistance) {
                        next.opacity = 255;
                    }
                    else {
                        next.opacity = 255 * dx / opacityDistance;
                    }
                }
            }
        });
    }
}