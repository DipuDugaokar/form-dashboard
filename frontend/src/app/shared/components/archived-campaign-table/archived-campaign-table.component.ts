
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormSummary } from '../../../core/models';

@Component({
  selector: 'app-archived-campaign-table',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './archived-campaign-table.component.html',
  styleUrls: ['./archived-campaign-table.component.css']
})
export class ArchivedCampaignTableComponent {

  @Input() campaigns: FormSummary[] = [];

  @Input() restoringFormId: string | number | null = null;

  @Output() restore = new EventEmitter<FormSummary>();

}
