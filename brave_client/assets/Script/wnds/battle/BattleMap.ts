import { Loader } from "../../api/io/Loader";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { ITimer } from "../../api/timer/ITimer";
import { E_TimeConfig } from "../../data/defs/com/E_TimeConfig";

/**基础移动速度 */
export const BATTLE_MAP_MOVE_SPEED = 168 / 1000;
/**移动速度比率 */
const SPEED_RATIO = [1.5, 1, 0.44, 0.2, 0.1];



/**
 * 战斗地图
 */
export class BattleMap {

    /**释放标志 */
    private _destroyed = false;
    /**图片地址 */
    protected plistUrl: string = null;
    /**图片资源 */
    protected plistAsset: cc.SpriteAtlas = null;
    /**图片 */
    protected layerSpriteList: cc.Node[] = [];
    /**图片宽度 */
    protected imgWidths: number[] = [];
    /**演员中心 */
    public actorBgMiddle = 0;


    /**
     * 构造函数
     * @param parent 父节点
     * @param url 资源目录
     */
    public constructor(parent: cc.Node, url: string, loadComplete?: Function) {

        this.plistUrl = url;

        const oriWidth = 1500;
        const oriHeight = 1334;
        const sw = WndMgr.getScreenWidth();
        const sh = WndMgr.getScreenHeight();
        const count = Math.round(sw / oriWidth) + 1;

        this.actorBgMiddle = -sh / 2 + (oriHeight - 727);

        Loader.load('plist/' + url, (asset: cc.SpriteAtlas, succ: boolean) => {
            if (this._destroyed || !succ || !asset) {
                return;
            }

            this.plistAsset = asset;
            asset.addRef();

            for (let i = 0, len = SPEED_RATIO.length; i < len; i++) {
                const spriteFrame = asset.getSpriteFrame((i + 1) + '');
                const layerSprite = new cc.Node();
                parent.addChild(layerSprite);

                this.imgWidths[i] = oriWidth;
                this.layerSpriteList[i] = layerSprite;

                layerSprite.anchorX = 0;
                layerSprite.width = oriWidth * count;
                layerSprite.height = oriHeight;
                layerSprite.zIndex = i === 0 ? 10 : (8 - i);

                let dy = 0;
                if (i === len - 1) {
                    layerSprite.anchorY = 1;
                    layerSprite.y = sh / 2;
                    dy = -oriHeight;
                    if (sh >= oriHeight) {
                        const rectHeight = spriteFrame.getRect().height;
                        layerSprite.scaleY = (sh - oriHeight + rectHeight + 18) / rectHeight;
                    }
                }
                else {
                    layerSprite.anchorY = 0;
                    layerSprite.y = -sh / 2;
                }

                for (let j = 0; j < count; j++) {
                    const img = new cc.Node();
                    const sp = img.addComponent(cc.Sprite);
                    layerSprite.addChild(img);

                    sp.sizeMode = cc.Sprite.SizeMode.RAW;
                    sp.type = cc.Sprite.Type.SIMPLE;
                    sp.spriteFrame = spriteFrame;
                    sp.trim = false;

                    img.anchorX = 0;
                    img.anchorY = 0;
                    img.x = j * oriWidth;
                    img.y = dy;
                    img.zIndex = j + 1;
                    img.width = oriWidth;
                    img.height = oriHeight;
                }
            }

            this.setMoveTime(0);

            if (loadComplete) {
                ITimer.callLater(this, loadComplete);
            }
        }, cc.SpriteAtlas);
    }


    /**释放 */
    public destroy(): boolean {

        if (this._destroyed) {
            return false;
        }
        this._destroyed = true;

        if (this.layerSpriteList) {
            for (let i = this.layerSpriteList.length - 1; i >= 0; i--) {
                this.layerSpriteList[i].destroy();
            }
            this.layerSpriteList = null;
        }

        const pa = this.plistAsset;
        this.plistAsset = null;
        if (pa) {   //延迟释放，防止连续挑战导致的连续加载
            ITimer.once(E_TimeConfig.Second * 9, pa, pa.decRef);
        }

        return true;
    }


    /**已释放 */
    public get destroyed() {
        return this._destroyed;
    }


    /**
     * 设置已移动时间
     * @param t 
     * @param inLeft 
     */
    public setMoveTime(t: number, inLeft = true): void {
        const imgs = this.layerSpriteList;
        const widths = this.imgWidths;
        const ratios = SPEED_RATIO;
        const moveDist = t * BATTLE_MAP_MOVE_SPEED;
        const sw = WndMgr.getScreenWidth();
        const offset = sw / 2;

        if (inLeft) {
            for (let i = imgs.length - 1; i >= 0; i--) {
                const dx = (moveDist * ratios[i]) % (widths[i] + 1);
                imgs[i].x = -offset - dx;
            }
        }
        else {
            for (let i = imgs.length - 1; i >= 0; i--) {
                const dx = (moveDist * ratios[i]) % (widths[i] + 1);
                imgs[i].x = -widths[i] + dx - offset;
            }
        }
    }


    /**
     * 获取图片地址
     * @returns 
     */
    public getPlistUrl(): string {
        return this.plistUrl;
    }


    /**
     * 显示
     * @param time 
     */
    public toShow(time: number): void {
        const list = this.layerSpriteList;
        for (let i = list.length - 1; i >= 0; i--) {
            const n = list[i];
            n.opacity = 0;
            cc.tween(n).to(time, { opacity: 255 }).start();
        }
    }


    /**
     * 隐藏
     * @param time 
     * @param autoDestroy 
     */
    public toHide(time: number, autoDestroy = true): void {
        const list = this.layerSpriteList;
        for (let i = list.length - 1; i >= 0; i--) {
            const n = list[i];
            cc.tween(n).to(time, { opacity: 0 }).start();
        }
        if (autoDestroy) {
            cc.tween(this).delay(time).call(() => {
                this.destroy();
            }).start();
        }
    }
}