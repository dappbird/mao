import { RectCut } from "./RectCut";


/**
 * 切割精灵
 */
export class RectCutSprite extends cc.Node {

    /**
     * 切割精灵
     * @param cut 
     * @param polygonIndex 
     */
    public constructor(cut: RectCut, polygonIndex: number) {
        super();

        const polygons = cut.getPolygons();
        if (!polygons || polygons.length <= polygonIndex) {
            return;
        }

        const asset = cut.getAsset();
        const texture = asset.getTexture();
        const gfx = (cc as any).gfx;

        const mr = this.addComponent(cc.MeshRenderer);
        const material = cc.Material.createWithBuiltin('unlit');
        material.define("USE_DIFFUSE_TEXTURE", true);
        material.setProperty('diffuseTexture', texture);
        mr.setMaterial(0, material);

        const mesh = mr.mesh = new cc.Mesh();
        mesh.init(new gfx.VertexFormat([
            { name: gfx.ATTR_POSITION, type: gfx.ATTR_TYPE_FLOAT32, num: 2 },
            { name: gfx.ATTR_UV0, type: gfx.ATTR_TYPE_FLOAT32, num: 2 },
            // { name: gfx.ATTR_COLOR, type: gfx.ATTR_TYPE_UINT8, num: 4, normalize: true },
        ]), 0, true);
        // mesh.setVertices(gfx.ATTR_COLOR, [cc.Color.RED, cc.Color.WHITE, cc.Color.GREEN, cc.Color.WHITE,]);

        const uvs = polygons[polygonIndex].slice();
        const [ps, idxs, size] = RectCut.processVertices(uvs, cut);
        mesh.setVertices(gfx.ATTR_POSITION, ps);
        mesh.setVertices(gfx.ATTR_UV0, uvs);
        mesh.setIndices(idxs, 0);

        //设置节点大小
        this.width = size.width;
        this.height = size.height;
        this.anchorX = this.anchorY = 0.5;
    }


    /**
     * 释放
     */
    public destroy(): boolean {
        const mr = this.getComponent(cc.MeshRenderer);
        if (mr) {
            if (mr.mesh) {
                mr.mesh.destroy();
                mr.mesh = null;
            }

            const material = mr.getMaterial(0);
            if (material) {
                material.destroy();
            }

            mr.destroy();
        }
        return super.destroy();
    }
}