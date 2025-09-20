import { Byte } from '../../api/io/Byte';
import { BriSkillEffectBase } from './BriSkillEffectBase';



/**战报-格挡属性枚举*/
export const enum E_BriBlock {
	/**基础信息*/
	BASE,
	/**格挡率 * 10000*/
	RATIO,
	/**枚举数量*/
	EnumCount
}


/**战报-格挡*/
export class BriBlock {
	/**缓存池*/
	private static POOL: BriBlock[] = [];

	/**创建入口*/
	public static create(json?: string): BriBlock {
		const c = this.POOL.pop() || new BriBlock();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**基础信息*/
	protected _base: BriSkillEffectBase = null;
	/**格挡率 * 10000 (int32)*/
	protected _ratio: number;


	/**构建函数-私有，防止外部创建*/
	private constructor() {
	}


	/**释放*/
	public destroy(): void {
		if (this._destroyed) {
			return;
		}
		this._destroyed = true;
		this.resetProperty(true);
		if (BriBlock.POOL.indexOf(this) === -1) {
			BriBlock.POOL.push(this);
		}
	}

	/**基础信息*/
	public get base() {
		return this._base;
	}


	/**格挡率 * 10000*/
	public get ratio() {
		return this._ratio;
	}


	/**格挡率 * 10000*/
	public set ratio(v: number) {
		this._ratio = v;
	}



	/**通过枚举获取值*/
	public getV(k: E_BriBlock): any {
		switch (k) {
			case E_BriBlock.BASE: return this._base;
			case E_BriBlock.RATIO: return this._ratio;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_BriBlock, v: any): void {
		switch (k) {
			case E_BriBlock.BASE: this._base = v; break;
			case E_BriBlock.RATIO: this._ratio = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//基础信息
		if (this._base) {
			this._base.destroy();
			this._base = null;
		}
		if (!fromDestroy) {
			this._base = BriSkillEffectBase.create();
		}
		//格挡率 * 10000
		this._ratio = 0;
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._base) {
			json.base = this._base.stringify(false);
		}
		if (this._ratio) {
			json.ratio = this._ratio;
		}

		return toString ? JSON.stringify(json) : json;
	}


	/**反序列化*/
	public parse(jsonv: string | any): this {
		this.resetProperty();
		if (!jsonv) {
			return this;
		}
		const json = typeof (jsonv) === 'string' ? JSON.parse(jsonv) : jsonv;
		if (json.base) {
			this._base.destroy();
			this._base = BriSkillEffectBase.create(json.base);
		}
		if (json.ratio) {
			this._ratio = json.ratio;
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		this._base.toBytes(byte);
		byte.writeInt32(this._ratio);
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._base.fromBytes(byte);
		this._ratio = byte.readInt32();
		return this;
	}


	/**克隆*/
	public clone(): BriBlock {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = BriBlock.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**比对不一致结果*/
	public getCompareInfo(other: BriBlock): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		//基础信息
		{
			const ui = this._base.getCompareInfo(other._base);
			if (ui && ui.length > 0) {
				updates.push(E_BriBlock.BASE, ui);
			}
		}
		if (this._ratio !== other._ratio) {
			updates.push(E_BriBlock.RATIO, this._ratio);
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}

}
