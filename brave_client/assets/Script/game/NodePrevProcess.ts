import { NodeUtils } from "../api/nodes/utils/NodeUtils";


/**节点初始化预处理 */
export abstract class NodePrevProcess {



    /**
     * 初始化
     */
    public static init(): void {
        NodeUtils.addInstantiateProcessCallback((node: cc.Node) => {
            this.defaultPrevProcess(node);
        });
    }


    /**
     * 默认处理
     * @param node 
     */
    private static defaultPrevProcess(node: cc.Node): void {
        //物品框
        if (node.name === 'wupinkuang_01') {
            const icon = NodeUtils.getChildByName(node, 'icon');
            icon.color = cc.Color.WHITE;
            return;
        }


        //递归预处理
        const cs = node.children;
        for (let i = 0, len = cs.length; i < len; i++) {
            this.defaultPrevProcess(cs[i]);
        }
    }
}