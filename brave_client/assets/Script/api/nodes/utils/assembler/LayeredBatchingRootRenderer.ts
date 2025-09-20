import { Loader } from "../../../io/Loader";
import LayeredBatchingAssembler, { BATCH_USE_IN_NATIVE as LAYER_BATCH_USE_IN_NATIVE } from "./LayeredBatchingAssembler";

const { ccclass } = cc._decorator;
const ccRenderFlow = (cc as any).RenderFlow;


/**
 * 分层渲染
 */
@ccclass
export class LayeredBatchingRootRenderer extends cc.Sprite {

    public onEnable(): void {
        super.onEnable();
        if (!CC_EDITOR && !(CC_NATIVERENDERER && !LAYER_BATCH_USE_IN_NATIVE)) {
            (this.node as any)._renderFlag |= ccRenderFlow.FLAG_POST_RENDER;
        }
    }

    /**
     * 重置渲染器
     */
    public _resetAssembler(): void {
        (this as any).setVertsDirty();
        const assembler = (this as any)._assembler = new LayeredBatchingAssembler();
        assembler.init(this);
    }


    /**
     * 设置为分层状态
     * @param node 
     */
    public static setInBatchMode(node: cc.Node): void {
        // const batch = node.getComponent(LayeredBatchingRootRenderer) || node.addComponent(LayeredBatchingRootRenderer);
        // if (batch) {
        //     batch.enabled = true;
        //     batch.type = cc.Sprite.Type.SLICED;
        //     batch.sizeMode = cc.Sprite.SizeMode.CUSTOM;
        //     Loader.loadDynamicSprite(node, 'images/common/empty');
        // }
    }
}