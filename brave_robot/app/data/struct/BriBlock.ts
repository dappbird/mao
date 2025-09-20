import { Byte } from '../../api/io/Byte';
import { BriSkillEffectBase } from './BriSkillEffectBase';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';



/**战报-格挡属性枚举*/
export const enum E_BriBlock {
	/**基础信息*/
	BASE = 0,
	/**格挡率 * 10000*/
	RATIO = 1,
	/**枚举数量*/
	EnumCount = 2
}


/**战报-格挡*/
export class BriBlock {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_BRI_BLOCK_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_BRI_BLOCK_TOTAL_EVENT_ID';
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


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = BriBlock.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];
			//基础信息
			if (idx === E_BriBlock.BASE) {
				const fui: string = us[i + 1];
				if (this._base) {
					this._base.processUpdate(fui);
				}
				else {
					console.error('BriBlock base is null when update.');
				}
				IAsync.dispatch(eventID, idx);
				i += 2;
				continue;
			}
			//格挡率 * 10000
			if (idx === E_BriBlock.RATIO) {
				const oldv = this._ratio;
				this._ratio = us[i + 1];
				IAsync.dispatch(eventID, idx, this._ratio, oldv);
				i += 2;
				continue;
			}

			console.error('[Struct Data] can not find enum in BriBlock with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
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


	/**全部更新*/
	protected dispatchTotalUpdate(): void {
		IAsync.dispatch(BriBlock.TOTAL_EVENT_ID, this.getV(0));
	}

}
