import { NodeUtils } from "../../../api/nodes/utils/NodeUtils";
import { LanguageUtils } from "../../../utils/LanguageUtils";
import ViewTabBtns from "../ViewTabBtns";

/**
 * 通用右下标签页
 */
export abstract class ComViewTabBtns {

    /**
     * 初始化
     * @param node 
     */
    public static init(node: cc.Node, labels: string[], wordIdxs?: number[]): string {
        const compent = node.getComponent(ViewTabBtns) || node.getComponentInChildren(ViewTabBtns);
        if (!compent) {
            return null;
        }
        const bg = compent.node;
        const chs = bg.children;

        for (let i = 0; i < labels.length; i++) {
            let btn = chs[i];
            if (!btn) {
                btn = NodeUtils.instantiate(chs[0]);
                bg.addChild(btn);
            }
            btn.zIndex = i + 1;
            btn.active = true;

            let wl: string = null;
            if (wordIdxs && wordIdxs.length >= i - 1 && wordIdxs[i] > 0) {
                wl = LanguageUtils.getV(wordIdxs[i], labels[i]);
            }
            else {
                wl = labels[i];
            }

            const btnChs = btn.children;
            for (let j = 0; j < btnChs.length; j++) {
                let n = btnChs[j].children[0];
                const word = n ? n.getComponent(cc.Label) : null;
                if (word) {
                    word.string = wl;
                }
            }
        }

        //隐藏没有必要显示的
        for (let i = labels.length; i < chs.length; i++) {
            chs[i].active = false;
        }

        //重置事件名
        compent.resetEventName();
        return compent.eventName;
    }

}