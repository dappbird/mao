import { MySimpleSpriteAssembler2D } from "./MySimpleSpriteAssembler2D";

const ccRenderFlow = (cc as any).RenderFlow;

// RenderFlow遍历过程中，需要防止子节点进入的函数
const RENDER_MASK = ccRenderFlow.FLAG_RENDER | ccRenderFlow.FLAG_POST_RENDER;
const PROP_DIRTY_MASK = ccRenderFlow.FLAG_OPACITY | ccRenderFlow.FLAG_WORLD_TRANSFORM;

/**分层使用到natvie上 */
export const BATCH_USE_IN_NATIVE = true;

// 通过开关控制仅在拥有该Assembler的根节点开启合批优化
// 用于避免该Assembler被嵌套使用
let BATCH_OPTIMIZE_SWITCH: boolean = true;


/**
 * 分层渲染
 */
export default class LayeredBatchingAssembler extends MySimpleSpriteAssembler2D {

    /**渲染层 */
    protected _layers: cc.Node[][] = null;

    /**
     * 填充渲染
     * @param comp 
     * @param renderer 
     * @returns 
     */
    public fillBuffers(comp: cc.Component, renderer: any) {

        super.fillBuffers(comp, renderer);

        if (CC_EDITOR || (CC_NATIVERENDERER && !BATCH_USE_IN_NATIVE)) {
            return;
        }

        if (!BATCH_OPTIMIZE_SWITCH) {
            return;
        }

        // 当前节点是自定义渲染的根节点，worldDirtyFlag属性将被逐层传递
        // 此处的dirtyFlag包含世界坐标变化、透明度变化。（参考render-flow.js的_children函数）
        const worldTransformFlag = renderer.worldMatDirty ? ccRenderFlow.FLAG_WORLD_TRANSFORM : 0;
        const worldOpacityFlag = renderer.parentOpacityDirty ? ccRenderFlow.FLAG_OPACITY_COLOR : 0;
        const queue: cc.Node[] = [];
        const layerList = [];

        this._layers = layerList;
        queue.push(comp.node);

        let queueIdx = 0;
        let layerQueueEndIdx = 1;
        let layer = [];

        comp.node["__gtDirtyFlag"] = worldTransformFlag | worldOpacityFlag;

        while (queueIdx < queue.length) {

            let haveChild = true;

            for (let childIdx = 0; haveChild; childIdx++) {

                haveChild = false;

                for (let qidx = queueIdx; qidx < layerQueueEndIdx; qidx++) {
                    const node = queue[qidx];
                    const c: any = node.children[childIdx];
                    if (!c) {
                        continue;
                    }

                    haveChild = true;

                    if (!c._activeInHierarchy
                        || c._opacity === 0
                        || c.scaleX === 0
                        || c.scaleY === 0) {
                        continue;
                    }

                    const gtRenderFlag = c._renderFlag & RENDER_MASK;
                    if (gtRenderFlag > 0) {
                        // 移除子节点的renderFlag，使renderFlow不执行它的RENDER函数
                        c["__gtRenderFlag"] = gtRenderFlag;
                        c._renderFlag &= ~gtRenderFlag;
                        layer.push(c);
                    }

                    // 逐层传递父节点的dirtyFlag
                    c["__gtDirtyFlag"] = node["__gtDirtyFlag"] | (c._renderFlag & PROP_DIRTY_MASK);
                    queue.push(c);
                }
            }

            // 完成当前层遍历，开始下一层遍历
            {
                queueIdx = layerQueueEndIdx;
                layerQueueEndIdx = queue.length;
                if (layer.length > 0) {
                    layerList.push(layer);
                    layer = [];
                }
            }
        }
    }


    /**
     * 前置渲染
     * @param comp 
     * @param renderer 
     * @returns 
     */
    public postFillBuffers(comp: any, renderer: any): void {

        // 记录worldMatDirty，函数退出时重置回去
        if (!BATCH_OPTIMIZE_SWITCH || !this._layers) {
            return;
        }

        // off优化开关，避免嵌套
        const originWorldMatDirty = renderer.worldMatDirty;
        BATCH_OPTIMIZE_SWITCH = false;

        // 按层级遍历所有子节点
        const flows = ccRenderFlow.flows;
        const layerList = this._layers;
        this._layers = null;

        for (let layerIdx = 0, layerLen = layerList.length; layerIdx < layerLen; layerIdx++) {
            const list = layerList[layerIdx];
            for (let listIdx = 0, listLen = list.length; listIdx < listLen; listIdx++) {
                const renderNode = list[listIdx];
                const gtRenderFlag = renderNode["__gtRenderFlag"];
                const gtDirtyFlag = renderNode["__gtDirtyFlag"];

                // 设置worldMatDirty，在引擎默认fillBuffers()中该变量用于判断是否更新世界坐标
                renderer.worldMatDirty = gtDirtyFlag > 0 ? 1 : 0;
                (renderNode as any)._renderFlag |= gtRenderFlag;

                // 调用子节点RenderFlow的剩余部分
                flows[gtRenderFlag]._func(renderNode);
            }
        }

        BATCH_OPTIMIZE_SWITCH = true;
        renderer.worldMatDirty = originWorldMatDirty;
    }
}