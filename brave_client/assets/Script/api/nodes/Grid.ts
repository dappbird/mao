import { ComConfig } from '../struct/ComConfig';
import { ITimer } from '../timer/ITimer';
import { ApiUtils } from '../utils/ApiUtils';
import { MyNode } from './MyNode';

/**
 * 行对齐方式
 */
const enum E_RowAlign {
    /**左 */
    Left = 1,
    /**中 */
    Middle,
    /**右 */
    Right,
    /**自适应平铺 */
    Auto
}

/**
 * 列对齐方式
 */
const enum E_ColAlign {
    /**上 */
    Top = 1,
    /**中 */
    Middle,
    /**下 */
    Bottom,
    /**自适应平铺 */
    Auto
}

/**格子节点 */
export class Grid extends MyNode {
    /**主排布方向，0-行宽固定，高自动扩展，1-列高固定，宽自动扩展 */
    public mainAlign = 0;

    /**元素左间距 */
    public offsetLeft = new ComConfig<string, number>(3);
    /**元素右间距 */
    public offsetRight = new ComConfig<string, number>(3);
    /**元素上间距 */
    public offsetTop = new ComConfig<string, number>(3);
    /**元素下间距 */
    public offsetBottom = new ComConfig<string, number>(3);

    /**行左缩进, -1-最后一个*/
    public offsetLeftRow = new ComConfig<number, number>(0);
    /**行右缩进, -1-最后一个*/
    public offsetRightRow = new ComConfig<number, number>(0);
    /**列上缩进, -1-最后一个 */
    public offsetTopCol = new ComConfig<number, number>(0);
    /**列下缩进, -1-最后一个 */
    public offsetBottomCol = new ComConfig<number, number>(0);

    /**对齐 1-左，2-中, 3-右，4-自适应平铺，<= 0 以第n个居中 (前16位为序号，后16位为坐标-0表示中间)*/
    public alignRows = new ComConfig<number, number>(4);
    /**对齐 1-上，2-中, 3-下，4-自适应平铺，<= 0以第n个居中 (前16位为序号，后16位为坐标-0表示中间)*/
    public alignCols = new ComConfig<number, number>(4);

    /**排布方向 0-从左到右/从上到下，1-从右到左/从下到上*/
    public directions = new ComConfig<number, number>(0);
    /**最大元素个数 <= 0-不限制，> 0-指定值*/
    public maxNums = new ComConfig<number, number>(0);
    /**最大宽度/高度 <= 0-不限制，> 0-指定值*/
    public maxSizes = new ComConfig<number, number>(0);

    /**是否需要更新 */
    protected needRefresh = false;
    /**所有子对象 */
    protected items: cc.Node[];

    /**
     * 格子节点
     */
    public constructor() {
        super();
        this.items = [];

        const myself = this;
        const cb = () => {
            myself.setNeedRefresh();
        };

        this.offsetLeft.setValueUpdateCallback(cb);
        this.offsetRight.setValueUpdateCallback(cb);
        this.offsetTop.setValueUpdateCallback(cb);
        this.offsetBottom.setValueUpdateCallback(cb);

        this.offsetLeftRow.setValueUpdateCallback(cb);
        this.offsetRightRow.setValueUpdateCallback(cb);
        this.offsetTopCol.setValueUpdateCallback(cb);
        this.offsetBottomCol.setValueUpdateCallback(cb);

        this.alignRows.setValueUpdateCallback(cb);
        this.alignCols.setValueUpdateCallback(cb);

        this.directions.setValueUpdateCallback(cb);
        this.maxNums.setValueUpdateCallback(cb);
        this.maxSizes.setValueUpdateCallback(cb);
    }

    /**
     * 释放
     */
    public destroy(): boolean {
        if (!this.destroyed) {
            this._doDestroy();
        }
        return super.destroy();
    }

    /**执行实际释放 */
    protected _doDestroy(): void {
        this.offsetLeft.destroy();
        this.offsetRight.destroy();
        this.offsetTop.destroy();
        this.offsetBottom.destroy();

        this.offsetLeftRow.destroy();
        this.offsetRightRow.destroy();
        this.offsetTopCol.destroy();
        this.offsetBottomCol.destroy();

        this.alignRows.destroy();
        this.alignCols.destroy();

        this.directions.destroy();
        this.maxNums.destroy();
        this.maxSizes.destroy();
    }

    /**设置宽度 */
    public setWidth(v: number): Grid {
        if (v !== this.width) {
            this.width = v;
            this.setNeedRefresh();
        }
        return this;
    }

    /**设置宽度 */
    public setHeight(v: number): Grid {
        if (v !== this.height) {
            this.height = v;
            this.setNeedRefresh();
        }
        return this;
    }

    /**获取对象数量 */
    public getItemCount(): number {
        return this.items.length;
    }

    /**获取指定元素 */
    public getItemByIndex(index: number): cc.Node {
        return this.items[index];
    }

    /**获取所有元素 */
    public getItems(): cc.Node[] {
        return this.items;
    }

    /**添加对象 */
    public addItem(item: cc.Node, index?: number, refresh = false): void {
        if (!item) {
            return;
        }

        this.addChildAtOrder(item, 1);

        if (index !== undefined) {
            this.items.splice(index, 0, item);
        }
        else {
            this.items.push(item);
        }

        if (refresh) {
            this.refresh(true);
        }
        else {
            this.setNeedRefresh();
        }
    }

    /**移除对象 */
    public removeItem(item: cc.Node, destroy = true, refresh = false): number {
        const items = this.items;
        const len = items.length;
        for (let i = 0; i < len; i++) {
            if (items[i] === item) {
                this.removeItemByIndex(i, destroy, refresh);
                return i;
            }
        }
        return -1;
    }

    /**
     * 移除对象
     * @param index 
     * @param destroy 
     * @param refresh 
     */
    public removeItemByIndex(index: number, destroy = true, refresh = false): cc.Node {
        let item = undefined;
        const items = this.items;
        if (index >= 0 && index < items.length) {
            item = items[index];
            items[index].removeFromParent(false);
            items.splice(index, 1);
            if (refresh) {
                this.refresh(true);
            }
            else {
                this.setNeedRefresh();
            }
            if (destroy && item.destroy) {
                item.destroy();
            }
        }
        return item;
    }

    /**清空所有对象 */
    public clearAllItem(destroy = true): Grid {
        for (let i = this.items.length - 1; i >= 0; i--) {
            this.removeItemByIndex(i, destroy, false);
        }
        return this;
    }

    /**设置需要刷新 */
    public setNeedRefresh(): Grid {
        this.needRefresh = true;
        ITimer.callLater(this, this.refresh);
        return this;
    }

    /**
     * 刷新列表
     * @param force 强制刷新
     */
    public refresh(force?: boolean): Grid {
        if (this.needRefresh || force) {
            this.updateItemsPosition();
            this.needRefresh = false;
        }
        return this;
    }

    /**更新元素位置 */
    protected updateItemsPosition(): void {
        //未设置宽高
        if (this.width === 0 && this.height === 0) {
            this.setNeedRefresh();
            return;
        }

        if (this.mainAlign === 0) {
            this.updatePositionVertical();
        }
        else {
            this.updatePositionHorizontal();
        }

        //坐标系转化
        ApiUtils.transformCoordinate(this.items, this.width, this.height);
    }

    /**
     * 纵向更新坐标
     */
    private updatePositionHorizontal(): void {
        const myself = this;
        const itemList = this.items;
        const itemListLen = itemList.length;
        const rowItems: cc.Node[] = [];

        this.width = 0;

        let nextIdx = 0;
        let limitHeight = 0;
        let colMaxHeight = 0;

        let colOffsetTop = 0;
        let colOffsetBottom = 0;
        let maxItemNum = 0;

        //下一行
        function next() {
            //读取配置
            colOffsetTop = myself.offsetTopCol.getV(nextIdx);
            colOffsetBottom = myself.offsetBottomCol.getV(nextIdx);

            maxItemNum = myself.maxNums.getV(nextIdx);
            const maxHeight = myself.maxSizes.getV(nextIdx);

            //设置变量
            colMaxHeight = myself.height - (colOffsetTop + colOffsetBottom);
            if (maxHeight > 0 && colMaxHeight > maxHeight) {
                colMaxHeight = maxHeight;
            }
            limitHeight = colMaxHeight;
        };

        let currentPosX = 0;

        //处理单行数据
        function processOne() {
            const dir = myself.directions.getV(nextIdx);
            const alignCol = myself.alignCols.getV(nextIdx);
            const rowItemLen = rowItems.length;

            //颠倒顺序
            if (dir === 1) {
                const swapLen = Math.floor(rowItemLen / 2);
                for (let i = 0; i < swapLen; i++) {
                    const t = rowItems[i];
                    rowItems[i] = rowItems[rowItemLen - 1 - i];
                    rowItems[rowItemLen - 1 - i] = t;
                }
            }

            //纵坐标
            {
                //上对齐
                let y = colOffsetTop;
                for (let i = 0; i < rowItemLen; i++) {
                    const item = rowItems[i];
                    const tdy = myself.offsetTop.getV(item.name);
                    const bdy = myself.offsetBottom.getV(item.name);
                    item.y = y + tdy + item.height * 0.5;
                    y += tdy + item.height + bdy;
                }
                const allh = y - colOffsetTop;

                switch (alignCol) {
                    case E_ColAlign.Bottom:
                        {
                            const dy = ((myself.height - colOffsetBottom) - allh) - colOffsetTop;
                            for (let i = 0; i < rowItemLen; i++) {
                                rowItems[i].y += dy;
                            }
                        }
                        break;

                    case E_ColAlign.Middle:
                        {
                            const dy = (colOffsetTop + (myself.height - colOffsetBottom) - allh) / 2 - colOffsetTop;
                            for (let i = 0; i < rowItemLen; i++) {
                                rowItems[i].y += dy;
                            }
                        }
                        break;

                    case E_ColAlign.Auto:
                        {
                            //被高度限制了，范围缩小，需要增加位移
                            let dy0 = 0;
                            const oldh = myself.height - colOffsetBottom - colOffsetTop;
                            if (oldh > colMaxHeight) {
                                dy0 = (oldh - colMaxHeight) / 2;
                            }
                            const dy = (colMaxHeight - allh) / rowItemLen;
                            for (let i = 0; i < rowItemLen; i++) {
                                rowItems[i].y += dy0 + dy * (i + 0.5);
                            }
                        }
                        break;

                    default://根据某元素对齐
                        {
                            //TODO
                        }
                        break;
                }
            }

            //x坐标
            {
                const alignRow = myself.alignRows.getV(nextIdx);
                let colMaxWidth = 0;

                for (let i = 0; i < rowItemLen; i++) {
                    const item = rowItems[i];
                    const ldx = myself.offsetLeft.getV(item.name);
                    const rdx = myself.offsetRight.getV(item.name);
                    const w = item.width + ldx + rdx;
                    if (w > colMaxWidth) {
                        colMaxWidth = w;
                    }
                }

                currentPosX += myself.offsetLeftRow.getV(nextIdx);

                switch (alignRow) {
                    case E_RowAlign.Left:
                        {
                            for (let i = 0; i < rowItemLen; i++) {
                                const item = rowItems[i];
                                const ldx = myself.offsetLeft.getV(item.name);
                                item.x = currentPosX + ldx + item.width * 0.5;
                            }
                        }
                        break;

                    case E_RowAlign.Right:
                        {
                            const px = currentPosX + colMaxWidth;
                            for (let i = 0; i < rowItemLen; i++) {
                                const item = rowItems[i];
                                const rdx = myself.offsetRight.getV(item.name);
                                item.x = px - rdx - item.width * 0.5;
                            }
                        }
                        break;

                    default:
                        {
                            const px = currentPosX + colMaxWidth / 2;
                            for (let i = 0; i < rowItemLen; i++) {
                                rowItems[i].x = px;
                            }
                        }
                        break;
                }

                //累计偏移
                currentPosX += colMaxWidth;
                currentPosX += myself.offsetRightRow.getV(nextIdx);
            }

            //清空
            rowItems.length = 0;
            nextIdx++;
        };

        next();

        for (let itemListIdx = 0; itemListIdx < itemListLen; itemListIdx++) {
            //达到数量限制
            if (maxItemNum > 0 && rowItems.length >= maxItemNum) {
                processOne();
                next();
                itemListIdx--;
                continue;
            }

            const item = itemList[itemListIdx];
            const tdy = myself.offsetTop.getV(item.name);
            const bdy = myself.offsetBottom.getV(item.name);
            const needSize = item.height + tdy + bdy;

            //未达到大小限制
            if (needSize <= limitHeight) {
                rowItems.push(item);
                limitHeight -= needSize;
                continue;
            }

            //只放它一个都放不下,只能放入
            if (rowItems.length === 0) {
                rowItems.push(item);
            }
            else {
                itemListIdx--;
            }

            processOne();
            next();
        }

        if (rowItems.length > 0) {
            processOne();
        }
        currentPosX += myself.offsetRightRow.getV(-1);
        this.width = currentPosX;
    }

    /**
     * 横向更新坐标
     */
    private updatePositionVertical(): void {
        const myself = this;
        const itemList = this.items;
        const itemListLen = itemList.length;
        const rowItems: cc.Node[] = [];

        this.height = 0;

        let nextIdx = 0;
        let limitWidth = 0;
        let rowMaxWidth = 0;

        let rowOffsetLeft = 0;
        let rowOffsetRight = 0;
        let maxItemNum = 0;

        //下一行
        function next() {
            //读取配置
            rowOffsetLeft = myself.offsetLeftRow.getV(nextIdx);
            rowOffsetRight = myself.offsetRightRow.getV(nextIdx);

            maxItemNum = myself.maxNums.getV(nextIdx);
            const maxWidth = myself.maxSizes.getV(nextIdx);

            //设置变量
            rowMaxWidth = myself.width - (rowOffsetLeft + rowOffsetRight);
            if (maxWidth > 0 && rowMaxWidth > maxWidth) {
                rowMaxWidth = maxWidth;
            }
            limitWidth = rowMaxWidth;
        };

        let currentPosY = 0;

        //处理单行数据
        function processOne() {
            const dir = myself.directions.getV(nextIdx);
            const alignRow = myself.alignRows.getV(nextIdx);
            const rowItemLen = rowItems.length;

            //颠倒顺序
            if (dir === 1) {
                const swapLen = Math.floor(rowItemLen / 2);
                for (let i = 0; i < swapLen; i++) {
                    const t = rowItems[i];
                    rowItems[i] = rowItems[rowItemLen - 1 - i];
                    rowItems[rowItemLen - 1 - i] = t;
                }
            }

            //横坐标
            {
                //左对齐
                let x = rowOffsetLeft;
                for (let i = 0; i < rowItemLen; i++) {
                    const item = rowItems[i];
                    const ldx = myself.offsetLeft.getV(item.name);
                    const rdx = myself.offsetRight.getV(item.name);
                    item.x = x + ldx + item.width * 0.5;
                    x += ldx + item.width + rdx;
                }
                const allw = x - rowOffsetLeft;

                switch (alignRow) {
                    case E_RowAlign.Right:
                        {
                            const dx = ((myself.width - rowOffsetRight) - allw) - rowOffsetLeft;
                            for (let i = 0; i < rowItemLen; i++) {
                                rowItems[i].x += dx;
                            }
                        }
                        break;

                    case E_RowAlign.Middle:
                        {
                            const dx = (rowOffsetLeft + (myself.width - rowOffsetRight) - allw) / 2 - rowOffsetLeft;
                            for (let i = 0; i < rowItemLen; i++) {
                                rowItems[i].x += dx;
                            }
                        }
                        break;

                    case E_RowAlign.Auto:
                        {
                            //被宽度限制了，范围缩小，需要增加位移
                            let dx0 = 0;
                            const oldw = myself.width - rowOffsetRight - rowOffsetLeft;
                            if (oldw > rowMaxWidth) {
                                dx0 = (oldw - rowMaxWidth) / 2;
                            }
                            const dx = (rowMaxWidth - allw) / rowItemLen;
                            for (let i = 0; i < rowItemLen; i++) {
                                rowItems[i].x += dx0 + dx * (i + 0.5);
                            }
                        }
                        break;

                    default://根据某元素对齐
                        {
                            // const idx = (alignRow >> 16) & 0xffff;
                            let x = alignRow & 0xffff;
                            if (x === 0) {
                                x = (rowOffsetLeft + myself.width - rowOffsetRight) / 2;
                            }
                            //TODO

                        }
                        break;
                }
            }

            //y坐标
            {
                const alignCol = myself.alignCols.getV(nextIdx);
                let rowMaxHeight = 0;

                for (let i = 0; i < rowItemLen; i++) {
                    const item = rowItems[i];
                    const tdy = myself.offsetTop.getV(item.name);
                    const bdy = myself.offsetBottom.getV(item.name);
                    const h = item.height + tdy + bdy;
                    if (h > rowMaxHeight) {
                        rowMaxHeight = h;
                    }
                }

                currentPosY += myself.offsetTopCol.getV(nextIdx);

                switch (alignCol) {
                    case E_ColAlign.Top:
                        {
                            for (let i = 0; i < rowItemLen; i++) {
                                const item = rowItems[i];
                                const tdy = myself.offsetTop.getV(item.name);
                                item.y = currentPosY + tdy + item.height * 0.5;
                            }
                        }
                        break;

                    case E_ColAlign.Bottom:
                        {
                            const py = currentPosY + rowMaxHeight;
                            for (let i = 0; i < rowItemLen; i++) {
                                const item = rowItems[i];
                                const bdy = myself.offsetBottom.getV(item.name);
                                item.y = py - bdy - item.height * 0.5;
                            }
                        }
                        break;

                    default:
                        {
                            const py = currentPosY + rowMaxHeight / 2;
                            for (let i = 0; i < rowItemLen; i++) {
                                rowItems[i].y = py;
                            }
                        }
                        break;
                }

                //累计偏移
                currentPosY += rowMaxHeight;
                currentPosY += myself.offsetBottomCol.getV(nextIdx);
            }

            //清空
            rowItems.length = 0;
            nextIdx++;
        };

        next();

        for (let itemListIdx = 0; itemListIdx < itemListLen; itemListIdx++) {
            //达到数量限制
            if (maxItemNum > 0 && rowItems.length >= maxItemNum) {
                processOne();
                next();
                itemListIdx--;
                continue;
            }

            const item = itemList[itemListIdx];
            const ldx = myself.offsetLeft.getV(item.name);
            const rdx = myself.offsetRight.getV(item.name);
            const needSize = item.width + ldx + rdx;

            //未达到大小限制
            if (needSize <= limitWidth) {
                rowItems.push(item);
                limitWidth -= needSize;
                continue;
            }

            //只放它一个都放不下,只能放入
            if (rowItems.length === 0) {
                rowItems.push(item);
            }
            else {
                itemListIdx--;
            }

            processOne();
            next();
        }

        if (rowItems.length > 0) {
            processOne();
        }
        currentPosY += myself.offsetBottomCol.getV(-1);
        this.height = currentPosY;
    }
}