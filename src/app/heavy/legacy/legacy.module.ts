import { NgModule } from '@angular/core';
import { LegacyCard } from './legacy.card';

/** NgModule that declares a non-standalone component. Modules cannot be deferred. */
@NgModule({ declarations: [LegacyCard], exports: [LegacyCard] })
export class LegacyModule {}