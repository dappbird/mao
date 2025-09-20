import { IAsync } from "../../api/event/IAsync";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { E_PetRare } from "../../data/defs/pet/E_PetRare";
import { Proto } from "../../proto/Proto";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndGetReward } from "../com/WndGetReward";


/**
 * 宠物-批量分解
 */
export class WndPetBatchDecompose extends PrefabUIWnd {

    /**
     * 初始化窗体
     */
    public init(): void {
        this.loadUIPrefab('pet/pet_batch_decompose');
    }


    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {

        NodeUtils.touchNodesOutside([node], this);

        //标题
        {
            const word = NodeUtils.getChildByName(node, 'title').getComponent(cc.Label);
            word.string = LanguageUtils.getV(427);
        }

        //说明
        {
            const word = NodeUtils.getChildByName(node, 'content').getComponent(cc.RichText);
            word.string = LanguageUtils.getV(428);
        }

        //返回按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_back');
            Button.addDefaultListener(btn, () => {
                this.close();
            });
        }

        //各个类型按钮
        {
            const btns = NodeUtils.getChildByName(node, 'btns').children;
            if (btns.length !== E_PetRare.EnumCount - 1) {
                console.error('WndPetBatchDecompose btn length !== ' + (E_PetRare.EnumCount - 1));
            }
            for (let i = 1; i < E_PetRare.EnumCount; i++) {
                Button.addDefaultListener(btns[i - 1], () => {
                    this.processBatch(i);
                });
            }
        }
    }


    /**
     * 批量分解
     * @param rare 
     */
    protected processBatch(rare: E_PetRare): void {
        IAsync.on(Proto.reqPetBatchDecompose(rare), this, (code: number, ids: number[], drop: string) => {
            if (0 === code && ids) {
                if (ids.length > 0) {
                    WndGetReward.open(drop);
                }
                else {
                    SuspendTip.add('找不到可以分解的宠物!');
                }
            }
            return true;
        });
    }
}