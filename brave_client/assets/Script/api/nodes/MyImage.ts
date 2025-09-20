import { BigImage } from './BigImage';
import { Loader } from '../io/Loader';
import { MyNode } from './MyNode';
import { ITimer } from '../timer/ITimer';


/**图片 */
export class MyImage extends MyNode {

    public constructor(skin?: string) {
        super();
        const sysImg = this.addComponent(cc.Sprite);
        sysImg.sizeMode = cc.Sprite.SizeMode.RAW;
        if (skin) {
            this.setSkin(skin);
        }
    }

    /**获取系统精灵 */
    public get sysImage() {
        return this.getComponent(cc.Sprite);
    }

    /**设置为九宫格模式 */
    public set9ggMode(): void {
        const img = this.sysImage;
        MyImage.init9gg(img.spriteFrame);
        img.sizeMode = cc.Sprite.SizeMode.CUSTOM;
        img.type = cc.Sprite.Type.SLICED;
    }

    /**设置皮肤 */
    public setSkin(skin: string): void {
        if (!skin || this.destroyed) {
            return;
        }

        const asset = Loader.getTextureAsset(skin, true);
        if (!asset) {
            ITimer.frameOnce(2, this, this.setSkin, [skin])
           // console.error('image res unknown:', skin);
            return;
        }

        let t2d: cc.Texture2D;
        const sysImg = this.getComponent(cc.Sprite);
        const spriteFrame = sysImg.spriteFrame;

        //释放旧的
        if (spriteFrame) {
            // const oldUrl = spriteFrame.url;
            // if (BigImage.isExist(url)){

            // }
        }

        if (asset instanceof cc.SpriteFrame) {
            sysImg.spriteFrame = asset;
            t2d = asset.getTexture();
            //还在加载中的资源
            if (!t2d) {
                BigImage.addLoadingUseLink(asset, this);
            }
        }
        else if (asset instanceof cc.Texture2D) {
            sysImg.spriteFrame = new cc.SpriteFrame(asset);
            t2d = asset;
        }

        if (t2d && this.width === 0) {
            this.width = t2d.width;
            this.height = t2d.height;
        }

        //添加新的
        if (sysImg.spriteFrame && this.width === 0) {
            const size = sysImg.spriteFrame.getOriginalSize();
            this.width = size.width;
            this.height = size.height;
        }
    }


    ////////////////////////////
    /**默认精灵大小存储位置 */
    private static defaultSpriteSize: cc.Size;

    /**
     * 获取精灵的大小
     * @param url 
     * @param size 0-width,1-height, 2-size 公用，others-size
     */
    public static getSpriteSize(url: string, size?: cc.Size | number): cc.Size | number {
        let dsz = this.defaultSpriteSize;
        if (!dsz) {
            dsz = this.defaultSpriteSize = cc.size(0, 0);
        }
        if (size !== undefined && typeof (size) === 'number') {
            const spriteFrame = Loader.getTextureAsset(url) as cc.SpriteFrame;
            if (spriteFrame) {
                const os = (spriteFrame as any)._originalSize;
                if (size === 2) {
                    dsz.width = os.width;
                    dsz.height = os.height;
                    return dsz;
                }
                else {
                    return size === 0 ? os.width : os.height;
                }
            }
            else {
                if (size === 2) {
                    dsz.width = 0;
                    dsz.height = 0;
                    return dsz;
                }
                else {
                    return 0;
                }
            }
        }
        else {
            size = (size as cc.Size) || cc.size(0, 0);
            const spriteFrame = Loader.getRes(url) as cc.SpriteFrame;
            if (spriteFrame) {
                const os = (spriteFrame as any)._originalSize;
                size.width = os.width;
                size.height = os.height;
            }
            else {
                BigImage.getDefaultSize(url, size);
            }
            return size;
        }
    }


    /**
     * 创建图片节点
     * @param sv 
     * @param prev 
     * @param dx 
     */
    public static createWithBigNumString(sv: string, prev: string, dx = 2): MyNode {
        let idx = 0;
        let w = 0;
        let h = 0;
        const node = new MyNode();

        while (idx < sv.length) {
            let cv = sv.charAt(idx++);
            switch (cv) {
                case '.':
                    cv = 'point'
                    break;
                case 'K':
                    cv = 'k';
                    break;
                case 'M':
                    cv = 'm';
                    break;
                case 'B':
                    cv = 'b';
                    break;
                case 'T':
                    cv = 't';
                    break;
                case 'b':
                    cv = 'bb';
                    break;
                default:
                    break;
            }

            const img = new MyImage(prev + cv);
            if (w > 0) {
                w += dx;
            }
            img.x = w;
            img.anchorX = 0;
            img.anchorY = 0;
            w += img.width;
            node.addChildAtOrder(img, 1);
            if (h < img.height) {
                h = img.height;
            }
        }

        node.width = w;
        node.height = h;

        w = w / 2;

        const y = -h / 2;
        const cs = node.children;
        for (let i = 0, size = cs.length; i < size; i++) {
            const img = cs[i];
            img.x -= w;
            img.y = y;
        }
        return node;
    }

    
    
    /**
     * 设置灰度
     * @param sp 
     * @param gray 
     * @returns 
     */
    public static setSpriteGray(sp: cc.Sprite | cc.Node, gray = true): void {
        if (!sp) {
            return;
        }
        if (sp instanceof cc.Node) {
            const sps = sp.getComponentsInChildren(cc.Sprite);
            if (sps) {
                for (let i = 0; i < sps.length; i++) {
                    this.setSpriteGray(sps[i], gray);
                }
            }
            return;
        }

        const material = cc.MaterialVariant.createWithBuiltin(gray ? '2d-gray-sprite' : '2d-sprite', sp);
        if (material) {
            sp.setMaterial(0, material);
        }
    }

    /**
     * 获取通用九宫格(九宫格的缩进可在此配置)
     * @param url 
     * @param w 
     * @param h 
     */
    public static init9gg(url: string | cc.SpriteFrame): void {
        let asset: cc.SpriteFrame;
        if (url instanceof cc.SpriteFrame) {
            asset = url;
        }
        else {
            asset = Loader.getTextureAsset(url, true) as cc.SpriteFrame;
        }

        if (!asset) {
            return;
        }

        let left = 0;
        let right = 0;
        let top = 0;
        let bottom = 0;

        //在此填写需要特殊处理的缩进信息
        switch (url) {

            default:
                {
                    const size = asset.getOriginalSize();
                    left = right = size.width / 3;
                    top = bottom = size.height / 3;
                }
                break;
        }

        //赋值
        asset.insetLeft = left;
        asset.insetRight = right;
        asset.insetTop = top;
        asset.insetBottom = bottom;
    }
}