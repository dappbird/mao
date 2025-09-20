import { Loader } from "../../../api/io/Loader";
import { NodeUtils } from "../../../api/nodes/utils/NodeUtils";
import { ApiUtils } from "../../../api/utils/ApiUtils";

/**
 * 宠物界面-装备
 */
export class PetEquipmentLayer extends cc.Node {

    /**预制节点 */
    protected prefabNode: cc.Node = null;
    /**宠物id */
    protected petId = 0;

    /**
     * 构造
     * @param cb 
     */
    public constructor(id: number, cb: Function) {
        super();
        this.petId = id;
        NodeUtils.addDefaultWidget(this);
        Loader.loadRes('prefabs/pet/pet_equipment', cc.Prefab, (err: any, res: cc.Prefab) => {
            if (ApiUtils.isDestroyed(this)) {
                return;
            }
            const node = NodeUtils.instantiate(res);
            node.zIndex = 1;
            this.addChild(node);
            cb && cb();

            //初始化ui
            this.prefabNode = node;
            this.initUI();
        });
    }


    /**初始化ui */
    protected initUI(): void {





    }
}